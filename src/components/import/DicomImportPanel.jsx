import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import FolderOpenIcon from '@mui/icons-material/FolderOpen';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';

function isDicomFile(file) {
  const fileName = file.name.toLowerCase();
  return fileName.endsWith('.dcm') || fileName.endsWith('.dicom');
}

function getFileKey(file) {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function formatSize(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

const DicomImportPanel = forwardRef(function DicomImportPanel({ onFilesChange }, ref) {
  const inputRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  useImperativeHandle(ref, () => ({ openFilePicker }), []);

  const totalSize = useMemo(() => {
    return files.reduce((sum, file) => sum + file.size, 0);
  }, [files]);

  const addFiles = (fileList) => {
    const selectedFiles = Array.from(fileList || []).filter(isDicomFile);

    setFiles((currentFiles) => {
      const existing = new Set(currentFiles.map(getFileKey));
      const uniqueFiles = selectedFiles.filter((file) => !existing.has(getFileKey(file)));
      const nextFiles = [...currentFiles, ...uniqueFiles];
      onFilesChange?.(nextFiles);
      return nextFiles;
    });
  };

  const removeFile = (fileToRemove) => {
    setFiles((currentFiles) => {
      const nextFiles = currentFiles.filter(
        (file) => getFileKey(file) !== getFileKey(fileToRemove)
      );
      onFilesChange?.(nextFiles);
      return nextFiles;
    });
  };

  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ p: 0, height: '100%', display: 'flex', flexDirection: 'column' }}>
        <Box sx={{ p: 2.5 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1.5}>
            <Box>
              <Typography variant="h6">Import DICOM study</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                Add local `.dcm` or `.dicom` files.
              </Typography>
            </Box>
            <Chip label="Local" color="primary" size="small" />
          </Stack>
        </Box>

        <Divider />

        <Box
          onDragOver={(event) => {
            event.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragActive(false);
            addFiles(event.dataTransfer.files);
          }}
          sx={{
            m: 2.5,
            minHeight: 210,
            display: 'grid',
            placeItems: 'center',
            border: '1px dashed',
            borderColor: dragActive ? 'primary.main' : 'divider',
            borderRadius: 2,
            bgcolor: dragActive ? 'rgba(103, 232, 249, 0.1)' : 'rgba(2, 6, 23, 0.34)',
            transition: 'border-color 160ms ease, background-color 160ms ease',
          }}
        >
          <Stack spacing={1.5} alignItems="center" textAlign="center">
            <Box
              sx={{
                width: 58,
                height: 58,
                display: 'grid',
                placeItems: 'center',
                borderRadius: 2,
                bgcolor: 'rgba(103, 232, 249, 0.12)',
                color: 'primary.main',
              }}
            >
              <UploadFileIcon sx={{ fontSize: 34 }} />
            </Box>
            <Box>
              <Typography fontWeight={700}>Drop DICOM files here</Typography>
              <Typography variant="body2" color="text.secondary">
                Multiple files can be imported as one stack.
              </Typography>
            </Box>
            <Button variant="contained" startIcon={<FolderOpenIcon />} onClick={openFilePicker}>
              Browse files
            </Button>
            <input
              ref={inputRef}
              hidden
              multiple
              accept=".dcm,.dicom"
              type="file"
              onChange={(event) => addFiles(event.target.files)}
            />
          </Stack>
        </Box>

        <Stack
          direction="row"
          justifyContent="space-between"
          spacing={2}
          sx={{ px: 2.5, pb: 2 }}
          color="text.secondary"
        >
          <Typography variant="body2">{files.length} files selected</Typography>
          <Typography variant="body2">{formatSize(totalSize)}</Typography>
        </Stack>

        <Divider />

        <List sx={{ flexGrow: 1, overflow: 'auto', py: 0 }}>
          {files.length === 0 ? (
            <Box sx={{ p: 2.5 }}>
              <Typography color="text.secondary">Selected DICOM files will appear here.</Typography>
            </Box>
          ) : (
            files.map((file) => (
              <ListItem
                key={getFileKey(file)}
                dense
                secondaryAction={
                  <IconButton edge="end" onClick={() => removeFile(file)}>
                    <DeleteIcon />
                  </IconButton>
                }
                sx={{
                  borderBottom: '1px solid',
                  borderColor: 'rgba(148, 163, 184, 0.1)',
                  '&:last-of-type': { borderBottom: 0 },
                }}
              >
                <InsertDriveFileIcon color="primary" fontSize="small" sx={{ mr: 1.25 }} />
                <ListItemText
                  primary={file.name}
                  secondary={formatSize(file.size)}
                  primaryTypographyProps={{ noWrap: true }}
                />
              </ListItem>
            ))
          )}
        </List>
      </CardContent>
    </Card>
  );
});

export default DicomImportPanel;
