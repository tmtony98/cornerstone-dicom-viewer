import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AssignmentIcon from '@mui/icons-material/Assignment';
import BiotechIcon from '@mui/icons-material/Biotech';
import PersonIcon from '@mui/icons-material/Person';
import SaveIcon from '@mui/icons-material/Save';
import StorageIcon from '@mui/icons-material/Storage';
import { useEffect, useMemo, useState } from 'react';
import { formatBytes } from '../../lib/dicom/metadata.js';

const EMPTY_ERRORS = [];

function DetailRow({ label, value }) {
  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ textAlign: 'right', maxWidth: 230 }} noWrap>
        {value || '—'}
      </Typography>
    </Stack>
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
  const [objective, setObjective] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (selectedCase) {
      setTitle(selectedCase.title || '');
      setObjective(selectedCase.objective || '');
      setNotes(selectedCase.notes || '');
      return;
    }

    setTitle(defaultTitle);
    setObjective('');
    setNotes('');
  }, [defaultTitle, selectedCase]);

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ p: 0 }}>
        <Box sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <AssignmentIcon color="primary" />
            <Box>
              <Typography variant="h6">Teaching case</Typography>
              <Typography variant="body2" color="text.secondary">
                Local LMS case context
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
              Case title
            </Typography>
            <Typography variant="h6" sx={{ mt: 0.25 }}>
              {hasStudy ? title || defaultTitle : 'No case imported'}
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
              label={`${metadata?.patientCount || 0} patient`}
              variant="outlined"
            />
          </Stack>

          <Divider />

          <Stack spacing={1.25}>
            <DetailRow label="Patient" value={metadata?.patientName} />
            <DetailRow label="Patient ID" value={metadata?.patientId} />
            <DetailRow label="Sex / DOB" value={[metadata?.patientSex, metadata?.patientBirthDate].filter(Boolean).join(' / ')} />
            <DetailRow label="Study date" value={[metadata?.studyDate, metadata?.studyTime].filter(Boolean).join(' ')} />
            <DetailRow label="Accession" value={metadata?.accessionNumber} />
            <DetailRow label="Body part" value={metadata?.bodyPart} />
            <DetailRow label="Series" value={metadata?.seriesDescription} />
            <DetailRow label="Matrix" value={metadata?.rows && metadata?.columns ? `${metadata.rows} x ${metadata.columns}` : ''} />
            <DetailRow label="Total size" value={formatBytes(metadata?.totalBytes)} />
          </Stack>

          <Divider />

          <TextField
            label="Case title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            disabled={!hasStudy}
            fullWidth
          />

          <TextField
            label="Learning objective"
            value={objective}
            onChange={(event) => setObjective(event.target.value)}
            placeholder="Example: Identify key CT findings and correlate with clinical presentation."
            multiline
            minRows={3}
            disabled={!hasStudy}
            fullWidth
          />

          <TextField
            label="Instructor notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder="Add teaching notes for this local demo case."
            multiline
            minRows={4}
            disabled={!hasStudy}
            fullWidth
          />

          <Button
            variant="contained"
            startIcon={<SaveIcon />}
            disabled={!hasStudy}
            onClick={() =>
              onSaveCase?.({
                title: title || defaultTitle,
                objective,
                notes,
                metadata,
              })
            }
          >
            Save teaching case
          </Button>
        </Stack>
      </CardContent>
    </Card>
  );
}
