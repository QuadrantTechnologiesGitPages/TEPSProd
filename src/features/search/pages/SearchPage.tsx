import { useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Drawer,
  IconButton,
  Stack,
  TextField,
  Typography
} from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import ResultItem from '@features/search/components/ResultItem';
import { SearchResult } from '@contracts/Search';

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState<{ skill?: string; location?: string }>({});
  const [shortlist, setShortlist] = useState<SearchResult[]>([]);
  const [openShortlist, setOpenShortlist] = useState(false);

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['search', query, filters],
    queryFn: () => {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (filters.skill) params.set('skill', filters.skill);
      if (filters.location) params.set('location', filters.location);
      return fetchJSON<{ results: SearchResult[] }>(`/api/search/match?${params}`);
    },
    enabled: false // only fetch on explicit action
  });

  function handleAddToShortlist(id: string) {
    const res = data?.results.find((r) => r.id === id);
    if (res && !shortlist.some((s) => s.id === id)) {
      setShortlist((prev) => [...prev, res]);
    }
  }

  return (
    <Stack spacing={2}>
      {/* Header */}
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="h5" fontWeight={700}>
          Search Requirements
        </Typography>
        <Button variant="outlined" onClick={() => setOpenShortlist(true)}>
          Shortlist ({shortlist.length})
        </Button>
      </Stack>

      {/* Search controls */}
      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" spacing={2}>
            <TextField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              label="Keywords"
              fullWidth
              InputProps={{
                endAdornment: <SearchOutlinedIcon color="action" />
              }}
            />
            <TextField
              value={filters.skill || ''}
              onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}
              label="Skill filter"
            />
            <TextField
              value={filters.location || ''}
              onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
              label="Location filter"
            />
            <Button variant="contained" onClick={() => refetch()} disabled={isFetching}>
              {isFetching ? 'Searching…' : 'Search'}
            </Button>
          </Stack>
        </CardContent>
      </Card>

      {/* Results */}
      <Stack spacing={2}>
        {isFetching && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        )}
        {data?.results?.map((r) => (
          <ResultItem
            key={r.id}
            result={r}
            onAddToShortlist={handleAddToShortlist}
            onDraftEmail={(id) => alert(`Draft email for candidate ${id} — to be wired`)}
            onOpen={(id) => alert(`Open candidate ${id} profile — to be wired`)}
          />
        ))}
      </Stack>

      {/* Shortlist Drawer */}
      <Drawer anchor="right" open={openShortlist} onClose={() => setOpenShortlist(false)}>
        <Box sx={{ width: 360, p: 2 }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">Shortlist</Typography>
            <IconButton onClick={() => setOpenShortlist(false)}>
              <CloseOutlinedIcon />
            </IconButton>
          </Stack>
          <Divider sx={{ my: 1 }} />
          {shortlist.length === 0 ? (
            <Typography variant="body2">No candidates shortlisted yet.</Typography>
          ) : (
            <Stack spacing={1}>
              {shortlist.map((s) => (
                <Chip
                  key={s.id}
                  label={s.full_name}
                  onDelete={() => setShortlist((prev) => prev.filter((x) => x.id !== s.id))}
                />
              ))}
            </Stack>
          )}
        </Box>
      </Drawer>
    </Stack>
  );
}
