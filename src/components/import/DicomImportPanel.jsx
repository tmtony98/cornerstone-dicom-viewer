import {
  Box,
  Button,
  Card,
  CardContent,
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
          <Typography variant="h6">Import DICOM study</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            Select local DICOM files for teaching review.
          </Typography>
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
            minHeight: 220,
            display: 'grid',
            placeItems: 'center',
            border: '1px dashed',
            borderColor: dragActive ? 'primary.main' : 'divider',
            borderRadius: 2,
            bgcolor: dragActive ? 'rgba(56, 189, 248, 0.08)' : 'rgba(15, 23, 42, 0.55)',
          }}
        >
          <Stack spacing={1.5} alignItems="center" textAlign="center">
            <UploadFileIcon color="primary" sx={{ fontSize: 44 }} />
            <Box>
              <Typography fontWeight={700}>Drop DICOM files here</Typography>
              <Typography variant="body2" color="text.secondary">
                Files ending in `.dcm` or `.dicom` are accepted.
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

        <Stack direction="row" spacing={2} sx={{ px: 2.5, pb: 2 }} color="text.secondary">
          <Typography variant="body2">{files.length} files</Typography>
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
                secondaryAction={
                  <IconButton edge="end" onClick={() => removeFile(file)}>
                    <DeleteIcon />
                  </IconButton>
                }
              >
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
