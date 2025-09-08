import { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  IconButton,
  Stack,
  Tooltip,
  Typography
} from '@mui/material';
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useQuery } from '@tanstack/react-query';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import EditNoteOutlinedIcon from '@mui/icons-material/EditNoteOutlined';

// ---- Types (kept local to make this file drop-in) ---------------------------------
type CaseState = 'Intake' | 'Qualifying' | 'ReadyToSubmit' | 'Submitted';

type CaseItem = {
  id: string;
  candidate_id: string;
  state: CaseState;
  sla_due_at: string; // ISO
  priority: 'Low' | 'Med' | 'High';
  owner: string;
  updated_at: string;
};

type CandidateLite = { id: string; full_name: string; visa_status?: string; location?: string; years_exp?: number };

// ---- Utilities -------------------------------------------------------------------
function parseISO(s: string) {
  const t = Date.parse(s);
  return Number.isNaN(t) ? new Date() : new Date(t);
}

function timeLeftLabel(iso: string) {
  const due = parseISO(iso).getTime();
  const now = Date.now();
  const ms = due - now;
  const abs = Math.abs(ms);
  const hours = Math.floor(abs / 36e5);
  const mins = Math.floor((abs % 36e5) / 6e4);
  const hhmm = `${hours}h ${mins}m`;
  return ms >= 0 ? `Due in ${hhmm}` : `Overdue by ${hhmm}`;
}

function slaColor(iso: string) {
  const due = parseISO(iso).getTime();
  const now = Date.now();
  const ms = due - now;
  if (ms < 0) return 'error'; // red
  if (ms <= 6 * 3600 * 1000) return 'warning'; // yellow if within 6h
  return 'success'; // green
}

const LANES: { key: CaseState; title: string }[] = [
  { key: 'Intake', title: 'Intake' },
  { key: 'Qualifying', title: 'Qualifying' },
  { key: 'ReadyToSubmit', title: 'Ready to Submit' },
  { key: 'Submitted', title: 'Submitted' }
];

// ---- Data fetching ---------------------------------------------------------------
async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

// ---- Board -----------------------------------------------------------------------
export default function CaseBoard() {
  // Cases
  const { data: casesRes, isLoading: loadingCases } = useQuery({
    queryKey: ['cases', 'mine'],
    queryFn: () => fetchJSON<{ items: CaseItem[] }>('/api/cases')
  });

  // Candidates (for card labels)
  const { data: candsRes, isLoading: loadingCands } = useQuery({
    queryKey: ['candidates', 'list'],
    queryFn: () => fetchJSON<{ items: CandidateLite[] }>('/api/candidates')
  });

  // Optimistic local state so DnD feels instant
  const [columns, setColumns] = useState<Record<CaseState, CaseItem[]>>({
    Intake: [],
    Qualifying: [],
    ReadyToSubmit: [],
    Submitted: []
  });

  // Build lookup for candidate display
  const candById = useMemo(() => {
    const map = new Map<string, CandidateLite>();
    (candsRes?.items || []).forEach((c) => map.set(c.id, c));
    return map;
  }, [candsRes]);

  // Seed columns once data arrives
  useEffect(() => {
    if (!casesRes?.items) return;
    const next: Record<CaseState, CaseItem[]> = { Intake: [], Qualifying: [], ReadyToSubmit: [], Submitted: [] };
    for (const k of Object.keys(next) as CaseState[]) {
      next[k] = casesRes.items.filter((c) => c.state === k).sort((a, b) => a.sla_due_at.localeCompare(b.sla_due_at));
    }
    setColumns(next);
  }, [casesRes]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;
    // active.id is case id; over.id is lane key or another card id depending on container
    const caseId = String(active.id);
    // Determine source and destination lanes
    let fromLane: CaseState | null = null;
    let item: CaseItem | null = null;
    (Object.keys(columns) as CaseState[]).forEach((lane) => {
      const idx = columns[lane].findIndex((c) => c.id === caseId);
      if (idx >= 0) {
        fromLane = lane;
        item = columns[lane][idx];
      }
    });
    if (!item || !fromLane) return;

    // If dropped over a lane container, over.id will be the lane key; otherwise keep lane same.
    const overId = String(over.id);
    const toLane: CaseState = (LANES.find((l) => l.key === overId)?.key as CaseState) || fromLane;

    if (toLane === fromLane) return; // same lane, ignore (we could add reordering with Sortable if desired)

    // Optimistic move across lanes; enforce simple FSM if needed here.
    const base = item as CaseItem; // <-- assert non-null after guard to satisfy TS
    const moved: CaseItem = { ...base, state: toLane, updated_at: new Date().toISOString() };
    setColumns((prev) => {
      const next = { ...prev };
      next[fromLane!] = prev[fromLane!].filter((c) => c.id !== caseId);
      next[toLane] = [moved, ...prev[toLane]];
      return next;
    });

    // TODO: call backend to persist move:
    // fetch(`/api/cases/${caseId}/state`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: toLane }) })
    //   .catch(() => setColumns(prev => prev)); // no-op rollback for now
  }

  if (loadingCases || loadingCands) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 2,
          alignItems: 'flex-start'
        }}
      >
        {LANES.map((lane) => {
          const items = columns[lane.key] || [];
          return (
            <Lane key={lane.key} id={lane.key} title={lane.title} count={items.length}>
              <SortableContext items={items.map((it) => it.id)} strategy={verticalListSortingStrategy}>
                <Stack spacing={1}>
                  {items.map((it) => (
                    <CaseCard key={it.id} item={it} cand={candById.get(it.candidate_id)} />
                  ))}
                </Stack>
              </SortableContext>
            </Lane>
          );
        })}
      </Box>
    </DndContext>
  );
}

// ---- Lane ------------------------------------------------------------------------
function Lane(props: { id: CaseState; title: string; count: number; children: React.ReactNode }) {
  return (
    <Box
      id={props.id}
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 2,
        p: 1.5,
        minHeight: 420,
        backgroundColor: 'background.paper'
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          {props.title}
        </Typography>
        <Chip size="small" label={props.count} />
      </Stack>
      <Box>{props.children}</Box>
    </Box>
  );
}

// ---- Card ------------------------------------------------------------------------
function CaseCard({ item, cand }: { item: CaseItem; cand?: CandidateLite }) {
  const color = slaColor(item.sla_due_at);
  const label = timeLeftLabel(item.sla_due_at);

  return (
    <Card
      id={item.id}
      variant="outlined"
      sx={{
        borderRadius: 2,
        '&:hover': { boxShadow: 3 }
      }}
    >
      <CardContent sx={{ pb: '8px !important' }}>
        <Stack spacing={0.5}>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="subtitle2" fontWeight={700}>
              {cand?.full_name || `Candidate ${item.candidate_id}`}
            </Typography>
            <Chip size="small" color={color as any} label={label} />
          </Stack>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            {cand?.visa_status && <Chip size="small" label={cand.visa_status} />}
            {cand?.location && <Chip size="small" label={cand.location} />}
            {typeof cand?.years_exp === 'number' && <Chip size="small" label={`${cand.years_exp}y exp`} />}
            <Chip size="small" label={`P: ${item.priority}`} />
          </Stack>
          <Stack direction="row" spacing={1} sx={{ pt: 0.5 }}>
            <Tooltip title="View details">
              <IconButton size="small" onClick={() => window.location.assign(`/case/${item.id}`)}>
                <InfoOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Add note">
              <IconButton size="small" onClick={() => alert('Add note – to be wired')}>
                <EditNoteOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Draft email">
              <IconButton size="small" onClick={() => window.location.assign('/comms')}>
                <EmailOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  );
}
