import {
  Box,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { formatBytes } from '../../lib/dicom/metadata.js';

const EMPTY_FILES = [];

export default function ImportedImageTable({ files = EMPTY_FILES }) {
  return (
    <Paper
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: 'rgba(17, 24, 39, 0.74)',
        overflow: 'hidden',
      }}
    >
      <Stack
        direction="row"
        justifyContent="space-between"
        alignItems="center"
        sx={{ px: 2, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Box>
          <Typography variant="subtitle1" fontWeight={700}>
            Imported image metadata
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Per-file parsed attributes from the selected study.
          </Typography>
        </Box>
        <Chip label={`${files.length} rows`} size="small" variant="outlined" />
      </Stack>

      <TableContainer sx={{ maxHeight: 260 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell>File</TableCell>
              <TableCell>Instance</TableCell>
              <TableCell>Series</TableCell>
              <TableCell align="right">Frames</TableCell>
              <TableCell>Matrix</TableCell>
              <TableCell align="right">Size</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {files.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Box sx={{ py: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                      Imported image metadata will appear here.
                    </Typography>
                  </Box>
                </TableCell>
              </TableRow>
            ) : (
              files.map((file, index) => (
                <TableRow
                  key={`${file.studyInstanceUid}-${file.seriesInstanceUid}-${file.instanceNumber}-${file.fileName}`}
                  hover
                >
                  <TableCell sx={{ maxWidth: 250 }}>
                    <Typography variant="body2" noWrap>
                      {file.fileName}
                    </Typography>
                  </TableCell>
                  <TableCell>{file.instanceNumber || index + 1}</TableCell>
                  <TableCell>
                    <Chip size="small" label={file.seriesNumber || '—'} variant="outlined" />
                  </TableCell>
                  <TableCell align="right">{file.numberOfFrames || 1}</TableCell>
                  <TableCell>
                    {file.rows && file.columns ? `${file.rows} x ${file.columns}` : '—'}
                  </TableCell>
                  <TableCell align="right">{formatBytes(file.fileSize)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
}
