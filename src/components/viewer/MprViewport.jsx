import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import {
  cache,
  Enums,
  RenderingEngine,
  setVolumesForViewports,
  volumeLoader,
} from '@cornerstonejs/core';
import { wadouri } from '@cornerstonejs/dicom-image-loader';
import { initializeCornerstone } from '../../lib/cornerstoneRuntime.js';

const { ViewportType, OrientationAxis } = Enums;
const EMPTY_FILES = [];

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2)}`;
}

function MprPane({ label, elementRef }) {
  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: 300,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: '#020617',
        overflow: 'hidden',
      }}
    >
      <Box ref={elementRef} sx={{ width: '100%', height: '100%' }} />
      <Typography
        variant="caption"
        sx={{
          position: 'absolute',
          top: 8,
          left: 8,
          px: 1,
          py: 0.5,
          borderRadius: 1,
          bgcolor: 'rgba(15, 23, 42, 0.82)',
        }}
      >
        {label}
      </Typography>
    </Box>
  );
}

export default function MprViewport({ files = EMPTY_FILES }) {
  const axialRef = useRef(null);
  const sagittalRef = useRef(null);
  const coronalRef = useRef(null);
  const renderingEngineRef = useRef(null);
  const volumeIdRef = useRef(makeId('cornerstoneStreamingImageVolume:mpr-volume'));
  const renderingEngineIdRef = useRef(makeId('mpr-rendering-engine'));
  const viewportIdsRef = useRef({
    axial: makeId('mpr-axial'),
    sagittal: makeId('mpr-sagittal'),
    coronal: makeId('mpr-coronal'),
  });
  const [status, setStatus] = useState({ type: 'idle', message: '' });

  const imageIds = useMemo(() => {
    if (!files.length) {
      return [];
    }

    return files.map((file) => wadouri.fileManager.add(file));
  }, [files]);

  useEffect(() => {
    const elements = {
      axial: axialRef.current,
      sagittal: sagittalRef.current,
      coronal: coronalRef.current,
    };

    if (!imageIds.length) {
      setStatus({ type: 'idle', message: '' });
      return undefined;
    }

    if (imageIds.length < 3) {
      setStatus({
        type: 'error',
        message: 'MPR needs a multi-slice CT/MRI series. Import at least 3 related DICOM slices.',
      });
      return undefined;
    }

    if (!elements.axial || !elements.sagittal || !elements.coronal) {
      return undefined;
    }

    let active = true;
    const volumeId = `${volumeIdRef.current}-${Date.now()}`;
    const viewportIds = viewportIdsRef.current;

    async function renderMpr() {
      setStatus({ type: 'loading', message: 'Building MPR volume' });

      try {
        await initializeCornerstone();

        if (!active) {
          return;
        }

        Object.values(elements).forEach((element) => {
          element.oncontextmenu = (event) => event.preventDefault();
        });

        const renderingEngine = new RenderingEngine(renderingEngineIdRef.current);
        renderingEngineRef.current = renderingEngine;

        renderingEngine.setViewports([
          {
            viewportId: viewportIds.axial,
            type: ViewportType.ORTHOGRAPHIC,
            element: elements.axial,
            defaultOptions: { orientation: OrientationAxis.AXIAL },
          },
          {
            viewportId: viewportIds.sagittal,
            type: ViewportType.ORTHOGRAPHIC,
            element: elements.sagittal,
            defaultOptions: { orientation: OrientationAxis.SAGITTAL },
          },
          {
            viewportId: viewportIds.coronal,
            type: ViewportType.ORTHOGRAPHIC,
            element: elements.coronal,
            defaultOptions: { orientation: OrientationAxis.CORONAL },
          },
        ]);

        const volume = await volumeLoader.createAndCacheVolume(volumeId, { imageIds });
        await volume.load();

        await setVolumesForViewports(
          renderingEngine,
          [{ volumeId }],
          [viewportIds.axial, viewportIds.sagittal, viewportIds.coronal],
          true
        );

        renderingEngine.renderViewports([
          viewportIds.axial,
          viewportIds.sagittal,
          viewportIds.coronal,
        ]);

        setStatus({ type: 'ready', message: 'MPR ready' });
      } catch (error) {
        setStatus({
          type: 'error',
          message:
            error.message ||
            'Unable to create MPR. This usually means the imported files are not one aligned CT/MRI series.',
        });
      }
    }

    renderMpr();

    return () => {
      active = false;
      renderingEngineRef.current?.destroy();
      renderingEngineRef.current = null;

      try {
        cache.removeVolumeLoadObject(volumeId);
      } catch {
        // Volume may not have reached cache if setup failed early.
      }
    };
  }, [imageIds]);

  const resetViews = () => {
    const renderingEngine = renderingEngineRef.current;

    if (!renderingEngine) {
      return;
    }

    const viewportIds = viewportIdsRef.current;
    [viewportIds.axial, viewportIds.sagittal, viewportIds.coronal].forEach((viewportId) => {
      const viewport = renderingEngine.getViewport(viewportId);
      viewport?.resetCamera();
    });
    renderingEngine.renderViewports([
      viewportIds.axial,
      viewportIds.sagittal,
      viewportIds.coronal,
    ]);
  };

  return (
    <Box
      sx={{
        minHeight: 640,
        position: 'relative',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: '#020617',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gridTemplateRows: '1fr 1fr',
          height: 640,
        }}
      >
        <MprPane label="Axial" elementRef={axialRef} />
        <MprPane label="Sagittal" elementRef={sagittalRef} />
        <MprPane label="Coronal" elementRef={coronalRef} />
        <Box
          sx={{
            p: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'rgba(15, 23, 42, 0.72)',
          }}
        >
          <Stack spacing={1.5}>
            <Typography variant="h6">MPR mode</Typography>
            <Typography variant="body2" color="text.secondary">
              Requires one aligned multi-slice CT/MRI series with valid geometry metadata.
            </Typography>
            <Button
              variant="outlined"
              startIcon={<RestartAltIcon />}
              disabled={status.type !== 'ready'}
              onClick={resetViews}
            >
              Reset views
            </Button>
          </Stack>
        </Box>
      </Box>

      {status.type === 'idle' ? (
        <Stack
          spacing={1}
          alignItems="center"
          justifyContent="center"
          sx={{ position: 'absolute', inset: 0, textAlign: 'center', p: 3 }}
        >
          <Typography variant="h4">MPR workspace</Typography>
          <Typography color="text.secondary">
            Import a multi-slice CT/MRI series to view axial, sagittal, and coronal planes.
          </Typography>
        </Stack>
      ) : null}

      {status.type === 'loading' ? (
        <Stack
          spacing={2}
          alignItems="center"
          justifyContent="center"
          sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(2, 6, 23, 0.78)' }}
        >
          <CircularProgress />
          <Typography>{status.message}</Typography>
        </Stack>
      ) : null}

      {status.type === 'error' ? (
        <Box sx={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
          <Alert severity="warning">{status.message}</Alert>
        </Box>
      ) : null}
    </Box>
  );
}
