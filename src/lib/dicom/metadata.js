import dicomParser from 'dicom-parser';

const TAGS = {
  patientName: 'x00100010',
  patientId: 'x00100020',
  patientBirthDate: 'x00100030',
  patientSex: 'x00100040',
  studyDate: 'x00080020',
  studyTime: 'x00080030',
  accessionNumber: 'x00080050',
  modality: 'x00080060',
  manufacturer: 'x00080070',
  studyDescription: 'x00081030',
  seriesDescription: 'x0008103e',
  bodyPart: 'x00180015',
  studyInstanceUid: 'x0020000d',
  seriesInstanceUid: 'x0020000e',
  seriesNumber: 'x00200011',
  instanceNumber: 'x00200013',
  imagePositionPatient: 'x00200032',
  imageOrientationPatient: 'x00200037',
  sliceLocation: 'x00201041',
  numberOfFrames: 'x00280008',
  rows: 'x00280010',
  columns: 'x00280011',
};

function cleanText(value, fallback = '') {
  if (!value) {
    return fallback;
  }

  return String(value).replaceAll('^', ' ').trim() || fallback;
}

function formatDate(value) {
  if (!value || value.length !== 8) {
    return value || '';
  }

  return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
}

function formatTime(value) {
  if (!value || value.length < 4) {
    return value || '';
  }

  return `${value.slice(0, 2)}:${value.slice(2, 4)}`;
}

function getString(dataSet, tag) {
  return cleanText(dataSet.string(tag));
}

function getUint(dataSet, tag) {
  const value = dataSet.uint16(tag);
  return Number.isFinite(value) ? value : '';
}

function getNumber(dataSet, tag) {
  const value = Number.parseFloat(dataSet.string(tag));
  return Number.isFinite(value) ? value : null;
}

function getFrameCount(dataSet) {
  const value = Number.parseInt(dataSet.string(TAGS.numberOfFrames), 10);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

function getNumberList(dataSet, tag) {
  return getString(dataSet, tag)
    .split('\\')
    .map((value) => Number.parseFloat(value))
    .filter(Number.isFinite);
}

function crossProduct(first, second) {
  return [
    first[1] * second[2] - first[2] * second[1],
    first[2] * second[0] - first[0] * second[2],
    first[0] * second[1] - first[1] * second[0],
  ];
}

function getSlicePosition(imagePositionPatient, imageOrientationPatient) {
  if (imagePositionPatient.length !== 3 || imageOrientationPatient.length !== 6) {
    return null;
  }

  const rowCosines = imageOrientationPatient.slice(0, 3);
  const columnCosines = imageOrientationPatient.slice(3, 6);
  const normal = crossProduct(rowCosines, columnCosines);

  return imagePositionPatient.reduce((sum, value, index) => sum + value * normal[index], 0);
}

async function parseFile(file, originalIndex) {
  const arrayBuffer = await file.arrayBuffer();
  const byteArray = new Uint8Array(arrayBuffer);
  const dataSet = dicomParser.parseDicom(byteArray, { untilTag: 'x7fe00010' });
  const imagePositionPatient = getNumberList(dataSet, TAGS.imagePositionPatient);
  const imageOrientationPatient = getNumberList(dataSet, TAGS.imageOrientationPatient);
  const slicePosition = getSlicePosition(imagePositionPatient, imageOrientationPatient);
  const sliceLocation = getNumber(dataSet, TAGS.sliceLocation);
  const instanceNumber = getString(dataSet, TAGS.instanceNumber);
  const instanceSort = Number.parseFloat(instanceNumber);

  return {
    originalIndex,
    fileName: file.name,
    fileSize: file.size,
    patientName: cleanText(getString(dataSet, TAGS.patientName), 'Unknown patient'),
    patientId: getString(dataSet, TAGS.patientId),
    patientBirthDate: formatDate(getString(dataSet, TAGS.patientBirthDate)),
    patientSex: getString(dataSet, TAGS.patientSex),
    studyDate: formatDate(getString(dataSet, TAGS.studyDate)),
    studyTime: formatTime(getString(dataSet, TAGS.studyTime)),
    accessionNumber: getString(dataSet, TAGS.accessionNumber),
    modality: getString(dataSet, TAGS.modality) || 'OT',
    manufacturer: getString(dataSet, TAGS.manufacturer),
    studyDescription: getString(dataSet, TAGS.studyDescription),
    seriesDescription: getString(dataSet, TAGS.seriesDescription),
    bodyPart: getString(dataSet, TAGS.bodyPart),
    studyInstanceUid: getString(dataSet, TAGS.studyInstanceUid),
    seriesInstanceUid: getString(dataSet, TAGS.seriesInstanceUid),
    seriesNumber: getString(dataSet, TAGS.seriesNumber),
    instanceNumber,
    instanceSort: Number.isFinite(instanceSort) ? instanceSort : null,
    slicePosition,
    sliceLocation,
    numberOfFrames: getFrameCount(dataSet),
    rows: getUint(dataSet, TAGS.rows),
    columns: getUint(dataSet, TAGS.columns),
  };
}

function compareNullableNumbers(first, second) {
  if (first === null && second === null) {
    return 0;
  }

  if (first === null) {
    return 1;
  }

  if (second === null) {
    return -1;
  }

  return first - second;
}

function compareDicomSlices(first, second) {
  const seriesCompare = String(first.seriesInstanceUid || '').localeCompare(
    String(second.seriesInstanceUid || '')
  );

  if (seriesCompare !== 0) {
    return seriesCompare;
  }

  return (
    compareNullableNumbers(first.slicePosition, second.slicePosition) ||
    compareNullableNumbers(first.sliceLocation, second.sliceLocation) ||
    compareNullableNumbers(first.instanceSort, second.instanceSort) ||
    first.fileName.localeCompare(second.fileName) ||
    first.originalIndex - second.originalIndex
  );
}

function summarize(parsedFiles) {
  const first = parsedFiles[0] || {};
  const uniqueSeries = new Set(parsedFiles.map((item) => item.seriesInstanceUid).filter(Boolean));
  const uniquePatients = new Set(parsedFiles.map((item) => item.patientId || item.patientName));
  const totalBytes = parsedFiles.reduce((sum, item) => sum + (item.fileSize || 0), 0);
  const imageCount = parsedFiles.reduce((sum, item) => sum + (item.numberOfFrames || 1), 0);

  return {
    ...first,
    imageCount,
    fileCount: parsedFiles.length,
    seriesCount: uniqueSeries.size || (parsedFiles.length ? 1 : 0),
    patientCount: uniquePatients.size,
    totalBytes,
    files: parsedFiles,
  };
}

export async function parseDicomFiles(files) {
  const inputFiles = Array.from(files || []);
  const results = await Promise.allSettled(inputFiles.map(parseFile));
  const parsed = results
    .filter((result) => result.status === 'fulfilled')
    .map((result) => result.value);
  const sortedParsed = [...parsed].sort(compareDicomSlices);
  const errors = results
    .filter((result) => result.status === 'rejected')
    .map((result) => result.reason?.message || 'Unable to parse DICOM file.');

  return {
    metadata: summarize(sortedParsed),
    sortedFiles: sortedParsed.map((item) => inputFiles[item.originalIndex]),
    errors,
  };
}

export function formatBytes(bytes = 0) {
  if (!bytes) {
    return '0 MB';
  }

  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
