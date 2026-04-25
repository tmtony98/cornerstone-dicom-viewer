import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Grid,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Typography,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import SchoolIcon from '@mui/icons-material/School';
import { useEffect, useRef, useState } from 'react';
import CaseInfoPanel from '../case/CaseInfoPanel.jsx';
import CaseLibraryPanel from '../case/CaseLibraryPanel.jsx';
import ImportedImageTable from '../case/ImportedImageTable.jsx';
import DicomImportPanel from '../import/DicomImportPanel.jsx';
import CornerstoneViewport from '../viewer/CornerstoneViewport.jsx';
import MprViewport from '../viewer/MprViewport.jsx';
import { parseDicomFiles } from '../../lib/dicom/metadata.js';

const CASE_LIBRARY_KEY = 'cornerstone-lms-viewer:cases';

export default function AppShell() {
  const [files, setFiles] = useState([]);
  const [metadata, setMetadata] = useState(null);
  const [metadataErrors, setMetadataErrors] = useState([]);
  const [metadataLoading, setMetadataLoading] = useState(false);
  const [savedCases, setSavedCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);
  const [viewerMode, setViewerMode] = useState('stack');
  const importPanelRef = useRef(null);

  useEffect(() => {
    try {
      const storedCases = JSON.parse(localStorage.getItem(CASE_LIBRARY_KEY) || '[]');
      setSavedCases(Array.isArray(storedCases) ? storedCases : []);
    } catch {
      setSavedCases([]);
    }
  }, []);

  const persistCases = (nextCases) => {
    setSavedCases(nextCases);
    localStorage.setItem(CASE_LIBRARY_KEY, JSON.stringify(nextCases));
  };

  const handleFilesChange = async (nextFiles) => {
    setSelectedCase(null);

    if (!nextFiles.length) {
      setFiles([]);
      setMetadata(null);
      setMetadataErrors([]);
      return;
    }

    setMetadataLoading(true);

    try {
      const result = await parseDicomFiles(nextFiles);
      setFiles(result.sortedFiles?.length ? result.sortedFiles : nextFiles);
      setMetadata(result.metadata);
      setMetadataErrors(result.errors);
    } catch (error) {
      setFiles(nextFiles);
      setMetadata(null);
      setMetadataErrors([error.message || 'Unable to parse selected DICOM files.']);
    } finally {
      setMetadataLoading(false);
    }
  };

  const handleSaveCase = (caseData) => {
    const nextCase = {
      ...caseData,
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      savedAt: new Date().toISOString(),
    };
    persistCases([nextCase, ...savedCases]);
    setSelectedCase(nextCase);
  };

  const handleSelectCase = (caseItem) => {
    setFiles([]);
    setMetadata(caseItem.metadata);
    setMetadataErrors([]);
    setSelectedCase(caseItem);
  };

  const handleDeleteCase = (caseId) => {
    const nextCases = savedCases.filter((caseItem) => caseItem.id !== caseId);
    persistCases(nextCases);

    if (selectedCase?.id === caseId) {
      setSelectedCase(null);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar
        position="static"
        elevation={0}
        sx={{
          bgcolor: 'rgba(15, 23, 42, 0.96)',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Toolbar sx={{ minHeight: 72 }}>
          <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexGrow: 1 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                display: 'grid',
                placeItems: 'center',
                borderRadius: 1,
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
              }}
            >
              <SchoolIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ lineHeight: 1.15 }}>
                DICOM Teaching Viewer
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Local study import powered by Cornerstone3D
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button
              variant="contained"
              startIcon={<UploadFileIcon />}
              onClick={() => importPanelRef.current?.openFilePicker()}
            >
              Import DICOM
            </Button>
            <Avatar sx={{ bgcolor: 'secondary.main', color: '#052e16', fontWeight: 800 }}>
              LMS
            </Avatar>
          </Stack>
        </Toolbar>
      </AppBar>

      <Box component="main" sx={{ p: 3 }}>
        <Grid container spacing={3}>
          <Grid item xs={3.5}>
            <Stack spacing={3}>
              <DicomImportPanel ref={importPanelRef} onFilesChange={handleFilesChange} />
              <CaseLibraryPanel
                cases={savedCases}
                onSelectCase={handleSelectCase}
                onDeleteCase={handleDeleteCase}
              />
            </Stack>
          </Grid>
          <Grid item xs={5.5}>
            <Stack spacing={1.5}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h6">
                    {viewerMode === 'mpr' ? 'Multiplanar viewer' : 'Stack viewer'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {viewerMode === 'mpr'
                      ? 'Axial, sagittal, and coronal volume reconstruction'
                      : 'Single viewport slice review with scroll, zoom, and pan'}
                  </Typography>
                </Box>
                <ToggleButtonGroup
                  exclusive
                  size="small"
                  value={viewerMode}
                  onChange={(_, value) => {
                    if (value) {
                      setViewerMode(value);
                    }
                  }}
                >
                  <ToggleButton value="stack">Stack</ToggleButton>
                  <ToggleButton value="mpr">MPR</ToggleButton>
                </ToggleButtonGroup>
              </Stack>
              {metadataLoading ? (
                <Alert icon={<CircularProgress size={18} />} severity="info">
                  Reading DICOM metadata
                </Alert>
              ) : null}
              {viewerMode === 'mpr' ? (
                <MprViewport files={files} />
              ) : (
                <CornerstoneViewport files={files} metadataFiles={metadata?.files || []} />
              )}
              <ImportedImageTable files={metadata?.files || []} />
            </Stack>
          </Grid>
          <Grid item xs={3}>
            <CaseInfoPanel
              metadata={metadata}
              errors={metadataErrors}
              selectedCase={selectedCase}
              onSaveCase={handleSaveCase}
            />
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
}
