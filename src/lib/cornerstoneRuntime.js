import { init as coreInit } from '@cornerstonejs/core';
import { init as dicomImageLoaderInit } from '@cornerstonejs/dicom-image-loader';

let initializationPromise;

export function initializeCornerstone() {
  if (initializationPromise) {
    return initializationPromise;
  }

  initializationPromise = (async () => {
    await coreInit();
    await dicomImageLoaderInit({
      maxWebWorkers: Math.max(1, Math.min(navigator.hardwareConcurrency || 1, 4)),
    });
  })();

  return initializationPromise;
}
