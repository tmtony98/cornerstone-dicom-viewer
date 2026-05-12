import {
  Alert,
  Box,
  Card,
  CardContent,
  Chip,
  Divider,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BiotechIcon from '@mui/icons-material/Biotech';
import EventNoteIcon from '@mui/icons-material/EventNote';
import GridOnIcon from '@mui/icons-material/GridOn';
import PersonIcon from '@mui/icons-material/Person';
import StorageIcon from '@mui/icons-material/Storage';
import { useEffect, useMemo, useState } from 'react';
import { formatBytes } from '../../lib/dicom/metadata.js';

const EMPTY_ERRORS = [];

function DetailRow({ label, value }) {
  return (
    <Stack
      direction="row"
      justifyContent="space-between"
      spacing={2}
      sx={{
        py: 0.75,
        borderBottom: '1px solid',
        borderColor: 'rgba(148, 163, 184, 0.1)',
        '&:last-of-type': { borderBottom: 0 },
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{ textAlign: 'right', maxWidth: 230, fontWeight: 700 }}
        noWrap
      >
        {value || '—'}
      </Typography>
    </Stack>
  );
}

function MetadataSection({ title, icon, children }) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'rgba(15, 23, 42, 0.52)',
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
        {icon}
        <Typography variant="subtitle2">{title}</Typography>
      </Stack>
      {children}
    </Paper>
  );
}

export default function CaseInfoPanel({
  metadata,
  errors = EMPTY_ERRORS,
  selectedCase,
  onSaveCase,
}) {
  const hasStudy = Boolean(metadata?.imageCount);
  const defaultTitle = useMemo(() => {
    if (!hasStudy) {
      return '';
    }

    return metadata.studyDescription || metadata.seriesDescription || 'Untitled DICOM case';
  }, [hasStudy, metadata]);
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (selectedCase) {
      setTitle(selectedCase.title || '');
      return;
    }

    setTitle(defaultTitle);
  }, [defaultTitle, selectedCase]);

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ p: 0 }}>
        <Box sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <AssignmentIcon color="primary" />
            <Box>
              <Typography variant="h6">Parsed DICOM data</Typography>
              <Typography variant="body2" color="text.secondary">
                Patient, study, and image attributes
              </Typography>
            </Box>
          </Stack>
        </Box>

        <Divider />

        <Stack spacing={2.25} sx={{ p: 2.5 }}>
          {errors.length ? (
            <Alert severity="warning">
              {errors.length} selected file{errors.length > 1 ? 's' : ''} could not be parsed for
              metadata.
            </Alert>
          ) : null}

          <Box>
            <Typography variant="overline" color="text.secondary">
              Study label
            </Typography>
            <Typography variant="h6" sx={{ mt: 0.25 }}>
              {hasStudy ? title || defaultTitle : 'No DICOM imported'}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Chip
              icon={<BiotechIcon />}
              label={hasStudy ? metadata.modality || 'OT' : 'Modality'}
              color={hasStudy ? 'primary' : 'default'}
              variant={hasStudy ? 'filled' : 'outlined'}
            />
            <Chip
              icon={<StorageIcon />}
              label={`${metadata?.imageCount || 0} images`}
              variant="outlined"
            />
            <Chip
              icon={<PersonIcon />}
              label={`${metadata?.patientCount || 0} patient${metadata?.patientCount === 1 ? '' : 's'}`}
              variant="outlined"
            />
          </Stack>

          <MetadataSection title="Patient" icon={<PersonIcon color="primary" fontSize="small" />}>
            <DetailRow label="Name" value={metadata?.patientName} />
            <DetailRow label="Patient ID" value={metadata?.patientId} />
            <DetailRow
              label="Sex / DOB"
              value={[metadata?.patientSex, metadata?.patientBirthDate].filter(Boolean).join(' / ')}
            />
          </MetadataSection>

          <MetadataSection title="Study" icon={<EventNoteIcon color="primary" fontSize="small" />}>
            <DetailRow
              label="Date / Time"
              value={[metadata?.studyDate, metadata?.studyTime].filter(Boolean).join(' ')}
            />
            <DetailRow label="Accession" value={metadata?.accessionNumber} />
            <DetailRow label="Body part" value={metadata?.bodyPart} />
            <DetailRow label="Series" value={metadata?.seriesDescription} />
          </MetadataSection>

          <MetadataSection title="Image geometry" icon={<GridOnIcon color="primary" fontSize="small" />}>
            <DetailRow
              label="Matrix"
              value={metadata?.rows && metadata?.columns ? `${metadata.rows} x ${metadata.columns}` : ''}
            />
            <DetailRow label="Total size" value={formatBytes(metadata?.totalBytes)} />
          </MetadataSection>
        </Stack>
      </CardContent>
    </Card>
  );
}
