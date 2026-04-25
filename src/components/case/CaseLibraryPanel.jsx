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
import FolderSpecialIcon from '@mui/icons-material/FolderSpecial';
import VisibilityIcon from '@mui/icons-material/Visibility';

export default function CaseLibraryPanel({ cases, onSelectCase, onDeleteCase }) {
  return (
    <Card variant="outlined">
      <CardContent sx={{ p: 0 }}>
        <Stack direction="row" spacing={1.25} alignItems="center" sx={{ p: 2 }}>
          <FolderSpecialIcon color="primary" />
          <Box>
            <Typography variant="h6">Case library</Typography>
            <Typography variant="body2" color="text.secondary">
              Saved locally in this browser
            </Typography>
          </Box>
        </Stack>

        <Divider />

        <List sx={{ maxHeight: 260, overflow: 'auto', py: 0 }}>
          {cases.length === 0 ? (
            <Box sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Saved teaching cases will appear here.
              </Typography>
            </Box>
          ) : (
            cases.map((caseItem) => (
              <ListItem
                key={caseItem.id}
                alignItems="flex-start"
                secondaryAction={
                  <IconButton edge="end" onClick={() => onDeleteCase(caseItem.id)}>
                    <DeleteIcon />
                  </IconButton>
                }
              >
                <ListItemText
                  primary={
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" fontWeight={700} noWrap>
                        {caseItem.title}
                      </Typography>
                      <Chip size="small" label={caseItem.metadata?.modality || 'OT'} />
                    </Stack>
                  }
                  secondary={
                    <Stack spacing={0.75} sx={{ mt: 0.75 }}>
                      <Typography variant="caption" color="text.secondary" noWrap>
                        {caseItem.metadata?.patientName || 'Unknown patient'} ·{' '}
                        {caseItem.metadata?.imageCount || 0} images
                      </Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={<VisibilityIcon />}
                        onClick={() => onSelectCase(caseItem)}
                        sx={{ alignSelf: 'flex-start' }}
                      >
                        Open context
                      </Button>
                    </Stack>
                  }
                />
              </ListItem>
            ))
          )}
        </List>
      </CardContent>
    </Card>
  );
}
