import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemText
} from '@mui/material';
import CaseBoard from '@features/dashboard/components/CaseBoard';

// ------- Utils -------
function parseISO(s: string) {
  const t = Date.parse(s);
  return Number.isNaN(t) ? new Date() : new Date(t);
}
function isSameUTCDate(a: Date, b: Date) {
  return a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth() && a.getUTCDate() === b.getUTCDate();
}
function hoursUntil(iso: string) {
  const due = parseISO(iso).getTime();
  return (due - Date.now()) / 36e5;
}

// ------- Data helpers -------
async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

type CaseItem = {
  id: string;
  candidate_id: string;
  state: 'Intake' | 'Qualifying' | 'ReadyToSubmit' | 'Submitted';
  sla_due_at: string;
  priority: 'Low' | 'Med' | 'High';
  owner: string;
  created_at: string;
  updated_at: string;
};

type CandidateLite = {
  id: string;
  full_name: string;
  visa_status?: string;
  location?: string;
  years_exp?: number;
  updated_at?: string;
};

// ------- KPI Card -------
function KpiCard({ title, value, caption }: { title: string; value: number | string; caption?: string }) {
  return (
    <Card sx={{ flex: '1 1 240px' }}>
      <CardContent>
        <Typography variant="body2" color="text.secondary">
          {title}
        </Typography>
        <Typography variant="h4" sx={{ fontWeight: 700, my: 0.5 }}>
          {value}
        </Typography>
        {caption && (
          <Typography variant="caption" color="text.secondary">
            {caption}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

// ------- Recent Activity (derived from case updates) -------
function RecentActivity({ items }: { items: CaseItem[] }) {
  const events = useMemo(() => {
    return [...items]
      .sort((a, b) => parseISO(b.updated_at).getTime() - parseISO(a.updated_at).getTime())
      .slice(0, 10)
      .map((c) => ({
        id: c.id,
        text: `Case ${c.id} updated`,
        when: new Date(c.updated_at).toLocaleString(),
        state: c.state
      }));
  }, [items]);

  if (events.length === 0) {
    return <Typography variant="body2">No recent activity.</Typography>;
  }

  return (
    <List dense>
      {events.map((e) => (
        <ListItem key={e.id} divider>
          <ListItemText
            primary={e.text}
            secondary={
              <span>
                {e.when} • <Chip size="small" label={e.state} sx={{ ml: 0.5 }} />
              </span>
            }
          />
        </ListItem>
      ))}
    </List>
  );
}

// ------- Page -------
export default function DashboardPage() {
  const nav = useNavigate();

  const { data: casesRes, isLoading: loadingCases } = useQuery({
    queryKey: ['cases', 'mine'],
    queryFn: () => fetchJSON<{ items: CaseItem[] }>('/api/cases')
  });

  const { data: candsRes, isLoading: loadingCands } = useQuery({
    queryKey: ['candidates', 'list'],
    queryFn: () => fetchJSON<{ items: CandidateLite[] }>('/api/candidates')
  });

  const now = new Date();

  const { activeCases, overdueCount, dueSoon24h, newOrUpdatedToday } = useMemo(() => {
    const cs = casesRes?.items ?? [];
    const cands = candsRes?.items ?? [];

    const activeCases = cs.length;

    const overdueCount = cs.filter((c) => parseISO(c.sla_due_at).getTime() - Date.now() < 0).length;

    const dueSoon24h = cs.filter((c) => {
      const h = hoursUntil(c.sla_due_at);
      return h >= 0 && h <= 24;
    }).length;

    const newOrUpdatedToday = cands.filter((c) => c.updated_at && isSameUTCDate(parseISO(c.updated_at!), now)).length;

    return { activeCases, overdueCount, dueSoon24h, newOrUpdatedToday };
  }, [casesRes, candsRes]);

  if (loadingCases || loadingCands) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  const cases = casesRes?.items ?? [];

  return (
    <Stack spacing={2}>
      {/* Header + quick actions */}
      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="h5" fontWeight={700}>
          Dashboard
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" onClick={() => nav('/candidates')}>Candidates</Button>
          <Button variant="contained" onClick={() => nav('/search')}>Search Requirements</Button>
        </Stack>
      </Stack>

      {/* KPIs */}
      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <KpiCard title="Active Cases" value={activeCases} caption="Total open in pipeline" />
        <KpiCard title="Overdue SLAs" value={overdueCount} caption="Immediate attention" />
        <KpiCard title="Due in 24h" value={dueSoon24h} caption="Plan follow-ups" />
        <KpiCard title="Updated Candidates Today" value={newOrUpdatedToday} caption="Recency matters" />
      </Box>

      {/* Case Board */}
      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
            <Typography variant="subtitle1" fontWeight={700}>
              My Cases
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Drag cards between lanes to update status (mocked).
            </Typography>
          </Stack>
          <CaseBoard />
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Recent Activity
          </Typography>
          <Divider sx={{ mb: 1 }} />
          <RecentActivity items={cases} />
        </CardContent>
      </Card>
    </Stack>
  );
}
