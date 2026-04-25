# DICOM Viewer Findings

## Current Behavior

- Stack mode implements wheel-through-volume review by rendering one 2D DICOM image on the canvas and moving through the image stack with the mouse wheel.
- Multi-file CT/MR series are treated as a stack when multiple DICOM slice files are imported.
- Single multi-frame DICOM files are expanded into individual scrollable stack frames.
- The imported image table shows each file's frame count so a single multi-frame file can be distinguished from a one-frame image.

## Limits

- True 3D volume rendering is not implemented.
- MPR exists, but it needs at least 3 aligned slices from the same CT/MR series with valid geometry metadata.
- Stack scrolling is not a shaded 3D reconstruction. It is slice-by-slice navigation through a 2D canvas, matching the wheel-through-volume behavior common in DICOM viewers.
