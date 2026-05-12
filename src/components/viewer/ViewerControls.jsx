import { Box, IconButton, Slider, Stack, Tooltip, Typography } from '@mui/material';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import FitScreenIcon from '@mui/icons-material/FitScreen';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';

export default function ViewerControls({
  currentIndex,
  imageCount,
  disabled = false,
  onPrevious,
  onNext,
  onReset,
  onResetView,
  onZoomIn,
  onZoomOut,
  onIndexChange,
  zoomPercent = 100,
}) {
  const hasStack = imageCount > 0;

  return (
    <Box
      sx={{
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: 12,
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'rgba(15, 23, 42, 0.88)',
        backdropFilter: 'blur(8px)',
        px: 1.5,
        py: 1,
        overflow: 'hidden',
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerMove={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onPointerCancel={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
    >
      <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
        <Tooltip title="Previous image">
          <span>
            <IconButton
              size="small"
              disabled={disabled || currentIndex <= 0}
              onClick={onPrevious}
            >
              <ChevronLeftIcon />
            </IconButton>
          </span>
        </Tooltip>

        <Slider
          min={0}
          max={Math.max(0, imageCount - 1)}
          value={Math.min(currentIndex, Math.max(0, imageCount - 1))}
          disabled={disabled || !hasStack}
          onChange={(_, value) => onIndexChange(Number(value))}
          size="small"
          sx={{ flex: '1 1 180px', minWidth: 120 }}
        />

        <Tooltip title="Next image">
          <span>
            <IconButton
              size="small"
              disabled={disabled || currentIndex >= imageCount - 1}
              onClick={onNext}
            >
              <ChevronRightIcon />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Reset to first image">
          <span>
            <IconButton size="small" disabled={disabled || !hasStack} onClick={onReset}>
              <RestartAltIcon />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Zoom out">
          <span>
            <IconButton size="small" disabled={disabled || !hasStack} onClick={onZoomOut}>
              <ZoomOutIcon />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Zoom in">
          <span>
            <IconButton size="small" disabled={disabled || !hasStack} onClick={onZoomIn}>
              <ZoomInIcon />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Fit image">
          <span>
            <IconButton size="small" disabled={disabled || !hasStack} onClick={onResetView}>
              <FitScreenIcon />
            </IconButton>
          </span>
        </Tooltip>

        <Typography
          variant="caption"
          sx={{
            flex: '0 0 auto',
            ml: 'auto',
            color: 'text.secondary',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {hasStack ? `${currentIndex + 1} / ${imageCount} | ${zoomPercent}%` : '0 / 0'}
        </Typography>
      </Stack>
    </Box>
  );
}
