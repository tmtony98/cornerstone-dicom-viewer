# DICOM Viewer Learning Guide

This project is a browser-based DICOM viewer built with React, MUI, Cornerstone3D, and `dicom-parser`.

## Main Flow

1. `src/main.jsx` mounts the React app and applies the MUI theme.
2. `src/App.jsx` renders the app shell.
3. `src/components/layout/AppShell.jsx` owns selected files, parsed metadata, loading state, and the Stack/MPR mode.
4. `src/lib/dicom/metadata.js` parses DICOM metadata and sorts slices before rendering.
5. `src/components/viewer/CornerstoneViewport.jsx` renders the normal stack viewer.
6. `src/components/viewer/MprViewport.jsx` renders axial, sagittal, and coronal views for suitable multi-slice series.

## Local Files

The viewer accepts `.dcm` and `.dicom` files through the Import DICOM button or page-level drag-and-drop. Files stay in the browser as local `File` objects; they are not uploaded.

`AppShell` filters selected files by extension, parses metadata, stores parse errors, and passes sorted file objects into the active viewer.

## Metadata Parsing

The parser reads each file with `file.arrayBuffer()` and uses:

```js
dicomParser.parseDicom(byteArray, { untilTag: 'x7fe00010' })
```

Stopping at Pixel Data keeps metadata parsing lightweight. Cornerstone handles pixel decoding later during viewport rendering.

The parser extracts patient, study, series, modality, geometry, matrix, frame count, and file size fields. It sorts slices using series UID, geometry-derived slice position, slice location, instance number, filename, and original import order.

## Stack Viewer

`CornerstoneViewport` converts local files into Cornerstone image IDs with:

```js
wadouri.fileManager.add(file)
```

It creates a Cornerstone rendering engine, enables a `STACK` viewport, loads the image stack, and exposes controls for slice navigation, zoom, pan, reset, and fit.

Multi-frame DICOM files are expanded into per-frame image IDs so the stack controls can move through individual frames.

## MPR Viewer

`MprViewport` creates one Cornerstone volume from the imported image IDs and renders three orthographic viewports:

- Axial
- Sagittal
- Coronal

MPR requires a related, aligned CT/MRI series with enough geometry metadata to build a volume.

## Runtime Setup

`src/lib/cornerstoneRuntime.js` initializes `@cornerstonejs/core` and `@cornerstonejs/dicom-image-loader` once, then reuses the same initialization promise. The DICOM image loader is configured with a capped worker count for browser performance.
