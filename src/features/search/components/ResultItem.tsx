import { memo } from 'react';
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Divider,
  IconButton,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import { SearchResult } from '@contracts/Search';

type Props = {
  result: SearchResult;
  onAddToShortlist?: (id: string) => void;
  onDraftEmail?: (id: string) => void;
  onOpen?: (id: string) => void; // open candidate profile
};

function ScoreBadge({ score }: { score: number }) {
  // Normalize 0..100 to color intent
  const intent = score >= 80 ? 'success' : score >= 60 ? 'warning' : 'default';
  return (
    <Chip
      size="small"
      color={intent as any}
      label={`Score ${Math.min(100, Math.max(0, Math.round(score)))}`}
      sx={{ fontWeight: 600 }}
    />
  );
}

function WhyMatch({ why }: { why: string[] }) {
  if (!why || why.length === 0) return null;
  return (
    <Box component="ul" sx={{ pl: 2, mb: 0, mt: 0.5 }}>
      {why.slice(0, 2).map((w, i) => (
        <li key={i}>
          <Typography variant="body2">{w}</Typography>
        </li>
      ))}
    </Box>
  );
}

const ResultItem = memo(function ResultItem({ result, onAddToShortlist, onDraftEmail, onOpen }: Props) {
  const open = () => (onOpen ? onOpen(result.id) : window.location.assign(`/candidate/${result.id}`));
  const add = () => (onAddToShortlist ? onAddToShortlist(result.id) : void 0);
  const draft = () => (onDraftEmail ? onDraftEmail(result.id) : window.location.assign('/comms'));

  return (
    <Card variant="outlined" sx={{ '&:hover': { boxShadow: 3 }, borderRadius: 2 }}>
      <CardActionArea onClick={open}>
        <CardContent>
          <Stack spacing={0.75}>
            {/* Header row */}
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="subtitle1" fontWeight={700} sx={{ mr: 1 }}>
                {result.full_name}
              </Typography>
              <ScoreBadge score={result.score} />
            </Stack>

            {/* Meta chips */}
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
              <Chip size="small" label={result.visa_status} />
              <Chip size="small" label={result.location} />
              <Chip size="small" label={`${result.years_exp}y exp`} />
              <Chip size="small" label={result.priority_bucket} />
            </Stack>

            {/* Tech stack / certs preview */}
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
              {result.tech_stack.slice(0, 5).map((t) => (
                <Chip key={t} size="small" variant="outlined" label={t} />
              ))}
              {result.certifications.slice(0, 3).map((c) => (
                <Chip key={c} size="small" variant="outlined" label={c} />
              ))}
            </Stack>

            {/* Why this match */}
            <WhyMatch why={result.why || []} />

            {/* Footer actions */}
            <Divider sx={{ my: 1 }} />
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Typography variant="body2" color="text.secondary">
                {result.last_note_summary || ''}
              </Typography>
              <Stack direction="row" spacing={1}>
                <Tooltip title="View candidate">
                  <IconButton size="small" onClick={(e) => (e.stopPropagation(), open())}>
                    <VisibilityOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Draft email">
                  <IconButton size="small" onClick={(e) => (e.stopPropagation(), draft())}>
                    <EmailOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Add to shortlist">
                  <IconButton size="small" onClick={(e) => (e.stopPropagation(), add())}>
                    <AddCircleOutlineOutlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>
          </Stack>
        </CardContent>
      </CardActionArea>
    </Card>
  );
});

export default ResultItem;
