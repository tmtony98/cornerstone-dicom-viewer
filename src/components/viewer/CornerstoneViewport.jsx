import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, CircularProgress, Stack, Typography } from '@mui/material';
import { Enums, EVENTS, RenderingEngine } from '@cornerstonejs/core';
import { wadouri } from '@cornerstonejs/dicom-image-loader';
import { initializeCornerstone } from '../../lib/cornerstoneRuntime.js';
import ViewerControls from './ViewerControls.jsx';

const { ViewportType } = Enums;
const EMPTY_FILES = [];
const TRACKPAD_SLICE_THRESHOLD = 12;
const WHEEL_RESET_DELAY_MS = 180;

function makeId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2)}`;
}

function getFrameCount(metadataFile) {
  const frameCount = Number(metadataFile?.numberOfFrames);
  return Number.isFinite(frameCount) && frameCount > 0 ? Math.floor(frameCount) : 1;
}

function getStackImageIds(files, metadataFiles) {
  return files.flatMap((file, index) => {
    const baseImageId = wadouri.fileManager.add(file);
    const frameCount = getFrameCount(metadataFiles[index]);

    if (frameCount <= 1) {
      return [baseImageId];
    }

    return [
      baseImageId,
      ...Array.from({ length: frameCount - 1 }, (_, frameIndex) => {
        return `${baseImageId}&frame=${frameIndex + 2}`;
      }),
    ];
  });
}

export default function CornerstoneViewport({ files = EMPTY_FILES, metadataFiles = EMPTY_FILES }) {
  const containerRef = useRef(null);
  const elementRef = useRef(null);
  const renderingEngineRef = useRef(null);
  const viewportIdRef = useRef(makeId('stack-viewport'));
  const renderingEngineIdRef = useRef(makeId('rendering-engine'));
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPanning, setIsPanning] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const currentIndexRef = useRef(0);
  const navigationLockedRef = useRef(false);
  const targetIndexRef = useRef(0);
  const panStartRef = useRef(null);
  const wheelDeltaRef = useRef(0);
  const wheelResetTimeoutRef = useRef();

  const imageIds = useMemo(() => {
    if (!files.length) {
      return [];
    }

    return getStackImageIds(files, metadataFiles);
  }, [files, metadataFiles]);

  useEffect(() => {
    const element = elementRef.current;

    if (!element || !imageIds.length) {
      setStatus({ type: 'idle', message: '' });
      setCurrentIndex(0);
      currentIndexRef.current = 0;
      targetIndexRef.current = 0;
      setZoomPercent(100);
      return undefined;
    }

    let active = true;
    let removeViewportListeners = () => {};

    async function renderStack() {
      setStatus({ type: 'loading', message: 'Preparing DICOM viewport' });

      try {
        await initializeCornerstone();

        if (!active) {
          return;
        }

        element.oncontextmenu = (event) => event.preventDefault();

        const renderingEngine = new RenderingEngine(renderingEngineIdRef.current);
        renderingEngineRef.current = renderingEngine;
        renderingEngine.enableElement({
          viewportId: viewportIdRef.current,
          element,
          type: ViewportType.STACK,
        });

        const viewport = renderingEngine.getViewport(viewportIdRef.current);
        await viewport.setStack(imageIds, 0);
        viewport.render();
        setCurrentIndex(0);
        currentIndexRef.current = 0;
        targetIndexRef.current = 0;
        setZoomPercent(Math.round(viewport.getZoom() * 100));
        setStatus({ type: 'ready', message: `${imageIds.length} images loaded` });

        const handleStackScroll = (event) => {
          currentIndexRef.current = event.detail.newImageIdIndex;
          targetIndexRef.current = event.detail.newImageIdIndex;
          setCurrentIndex(event.detail.newImageIdIndex);
        };

        const handleNewImage = (event) => {
          if (!navigationLockedRef.current || targetIndexRef.current === event.detail.imageIdIndex) {
            currentIndexRef.current = event.detail.imageIdIndex;
            setCurrentIndex(event.detail.imageIdIndex);
          }
          setZoomPercent(Math.round(viewport.getZoom() * 100));
        };

        element.addEventListener(EVENTS.STACK_VIEWPORT_SCROLL, handleStackScroll);
        element.addEventListener(EVENTS.STACK_NEW_IMAGE, handleNewImage);
        removeViewportListeners = () => {
          element.removeEventListener(EVENTS.STACK_VIEWPORT_SCROLL, handleStackScroll);
          element.removeEventListener(EVENTS.STACK_NEW_IMAGE, handleNewImage);
        };
      } catch (error) {
        setStatus({
          type: 'error',
          message: error.message || 'Unable to render DICOM files.',
        });
      }
    }

    renderStack();

    return () => {
      active = false;
      clearTimeout(wheelResetTimeoutRef.current);
      removeViewportListeners();
      renderingEngineRef.current?.destroy();
      renderingEngineRef.current = null;
    };
  }, [imageIds]);

  const runNavigationQueue = async () => {
    const viewport = renderingEngineRef.current?.getViewport(viewportIdRef.current);

    if (!viewport || !imageIds.length || navigationLockedRef.current) {
      return;
    }

    navigationLockedRef.current = true;

    try {
      while (targetIndexRef.current !== viewport.getCurrentImageIdIndex()) {
        const nextIndex = targetIndexRef.current;
        await viewport.setImageIdIndex(nextIndex);
        viewport.render();

        const renderedIndex = viewport.getCurrentImageIdIndex();
        if (targetIndexRef.current === renderedIndex) {
          currentIndexRef.current = renderedIndex;
          setCurrentIndex(renderedIndex);
        }
        setZoomPercent(Math.round(viewport.getZoom() * 100));
      }
    } catch (error) {
      const renderedIndex = viewport.getCurrentImageIdIndex();
      currentIndexRef.current = renderedIndex;
      targetIndexRef.current = renderedIndex;
      setCurrentIndex(renderedIndex);
      setStatus({
        type: 'error',
        message: error.message || 'Unable to change DICOM image.',
      });
    } finally {
      navigationLockedRef.current = false;

      if (targetIndexRef.current !== viewport.getCurrentImageIdIndex()) {
        runNavigationQueue();
      }
    }
  };

  const goToIndex = (index) => {
    if (!imageIds.length) {
      return;
    }

    const nextIndex = Math.max(0, Math.min(index, imageIds.length - 1));
    targetIndexRef.current = nextIndex;
    currentIndexRef.current = nextIndex;
    setCurrentIndex(nextIndex);
    runNavigationQueue();
  };

  const getViewport = () => renderingEngineRef.current?.getViewport(viewportIdRef.current);

  const zoomBy = (factor) => {
    const viewport = getViewport();

    if (!viewport) {
      return;
    }

    const zoom = viewport.getZoom();
    viewport.setZoom(Math.max(0.2, Math.min(zoom * factor, 8)));
    viewport.render();
    setZoomPercent(Math.round(viewport.getZoom() * 100));
  };

  const getWheelDeltaY = (event) => {
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
      return event.deltaY * 16;
    }

    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
      return event.deltaY * 240;
    }

    return event.deltaY;
  };

  const getWheelSliceDelta = (event) => {
    const deltaY = getWheelDeltaY(event);

    if (deltaY === 0) {
      return 0;
    }

    const isDiscreteWheel =
      event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || Math.abs(event.deltaY) >= 50;

    if (isDiscreteWheel) {
      wheelDeltaRef.current = 0;
      return deltaY > 0 ? 1 : -1;
    }

    wheelDeltaRef.current += deltaY;
    clearTimeout(wheelResetTimeoutRef.current);
    wheelResetTimeoutRef.current = window.setTimeout(() => {
      wheelDeltaRef.current = 0;
    }, WHEEL_RESET_DELAY_MS);

    const sliceDelta = Math.trunc(wheelDeltaRef.current / TRACKPAD_SLICE_THRESHOLD);

    if (sliceDelta === 0) {
      return 0;
    }

    wheelDeltaRef.current -= sliceDelta * TRACKPAD_SLICE_THRESHOLD;
    return sliceDelta;
  };

  const scrollStackByWheel = (event) => {
    if (imageIds.length <= 1) {
      return;
    }

    const sliceDelta = getWheelSliceDelta(event);
    if (sliceDelta === 0) {
      return;
    }

    goToIndex(targetIndexRef.current + sliceDelta);
  };

  const resetView = () => {
    const viewport = getViewport();

    if (!viewport) {
      return;
    }

    viewport.resetCamera();
    viewport.render();
    setZoomPercent(Math.round(viewport.getZoom() * 100));
  };

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return undefined;
    }

    const handleWheel = (event) => {
      if (status.type !== 'ready') {
        return;
      }

      event.preventDefault();

      if (event.ctrlKey || event.metaKey) {
        zoomBy(event.deltaY > 0 ? 0.9 : 1.1);
        return;
      }

      scrollStackByWheel(event);
    };

    container.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  });

  return (
    <Box
      ref={containerRef}
      sx={{
        height: 640,
        position: 'relative',
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: '#020617',
        cursor: status.type === 'ready' ? (isPanning ? 'grabbing' : 'grab') : 'default',
        userSelect: 'none',
      }}
      onPointerDown={(event) => {
        if (status.type !== 'ready' || event.button !== 0) {
          return;
        }

        const viewport = getViewport();

        if (!viewport) {
          return;
        }

        event.currentTarget.setPointerCapture(event.pointerId);
        panStartRef.current = {
          x: event.clientX,
          y: event.clientY,
          pan: viewport.getPan(),
        };
        setIsPanning(true);
      }}
      onPointerMove={(event) => {
        if (!isPanning || !panStartRef.current) {
          return;
        }

        const viewport = getViewport();

        if (!viewport) {
          return;
        }

        const deltaX = event.clientX - panStartRef.current.x;
        const deltaY = event.clientY - panStartRef.current.y;
        viewport.setPan([
          panStartRef.current.pan[0] + deltaX,
          panStartRef.current.pan[1] + deltaY,
        ]);
        viewport.render();
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId);
        }
        panStartRef.current = null;
        setIsPanning(false);
      }}
      onPointerCancel={() => {
        panStartRef.current = null;
        setIsPanning(false);
      }}
    >
      <Box ref={elementRef} sx={{ width: '100%', height: '100%' }} />

      {status.type === 'idle' ? (
        <Stack
          spacing={1}
          alignItems="center"
          justifyContent="center"
          sx={{ position: 'absolute', inset: 0, textAlign: 'center', p: 3 }}
        >
          <Typography variant="h4">Viewer workspace</Typography>
          <Typography color="text.secondary">
            Import one or more DICOM files to render the image stack.
          </Typography>
        </Stack>
      ) : null}

      {status.type === 'loading' ? (
        <Stack
          spacing={2}
          alignItems="center"
          justifyContent="center"
          sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(2, 6, 23, 0.72)' }}
        >
          <CircularProgress />
          <Typography>{status.message}</Typography>
        </Stack>
      ) : null}

      {status.type === 'ready' ? (
        <Box sx={{ position: 'absolute', left: 12, top: 12 }}>
          <Typography
            variant="caption"
            sx={{ px: 1, py: 0.5, borderRadius: 1, bgcolor: 'rgba(15, 23, 42, 0.82)' }}
          >
            {status.message}
          </Typography>
        </Box>
      ) : null}

      <ViewerControls
        currentIndex={currentIndex}
        imageCount={imageIds.length}
        disabled={status.type !== 'ready'}
        onPrevious={() => goToIndex(currentIndexRef.current - 1)}
        onNext={() => goToIndex(currentIndexRef.current + 1)}
        onReset={() => goToIndex(0)}
        onZoomIn={() => zoomBy(1.2)}
        onZoomOut={() => zoomBy(0.84)}
        onResetView={resetView}
        onIndexChange={goToIndex}
        zoomPercent={zoomPercent}
      />

      {status.type === 'error' ? (
        <Box sx={{ position: 'absolute', left: 16, right: 16, bottom: 16 }}>
          <Alert severity="error">{status.message}</Alert>
        </Box>
      ) : null}
    </Box>
  );
}
