import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Typography,
  Chip,
  Divider,
  Alert,
  Snackbar
} from '@mui/material';
import VerificationPanel, { VerificationChecklist } from '@features/cases/components/VerificationPanel';

type CaseItem = {
  id: string;
  candidate_id: string;
  state: 'Intake' | 'Qualifying' | 'ReadyToSubmit' | 'Submitted';
  sla_due_at: string;
  priority: 'Low' | 'Med' | 'High';
  owner: string;
  created_at: string;
  updated_at: string;
  verificationChecklist?: VerificationChecklist; // mock-phase augmentation
};

type CandidateLite = {
  id: string;
  full_name: string;
  visa_status?: string;
  location?: string;
  years_exp?: number;
};

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export default function CaseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data: casesRes, isLoading: loadingCases, isError: casesErr } = useQuery({
    queryKey: ['cases', 'mine'],
    queryFn: () => fetchJSON<{ items: CaseItem[] }>('/api/cases')
  });

  const { data: candsRes, isLoading: loadingCands } = useQuery({
    queryKey: ['candidates', 'list'],
    queryFn: () => fetchJSON<{ items: CandidateLite[] }>('/api/candidates')
  });

  const found = useMemo(() => casesRes?.items.find((c) => c.id === id), [casesRes, id]);
  const cand = useMemo(
    () => candsRes?.items.find((x) => x.id === found?.candidate_id),
    [candsRes, found?.candidate_id]
  );

  const [toast, setToast] = useState<{ open: boolean; msg: string; sev: 'success' | 'error' }>({
    open: false,
    msg: '',
    sev: 'success'
  });

  if (loadingCases || loadingCands) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (casesErr || !found) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Case not found or failed to load.
        </Alert>
        <Typography variant="body2" sx={{ cursor: 'pointer' }} onClick={() => nav('/dashboard')}>
          Back to Dashboard
        </Typography>
      </Box>
    );
  }

  const checklist: VerificationChecklist =
    found.verificationChecklist ?? {
      linkedInVerified: false,
      educationVerified: false,
      experienceVerified: false,
      referencesChecked: false,
      verifiedBy: '',
      verificationNotes: '',
      timestamps: {},
      attachments: []
    };

  async function handleSaveVerification(next: VerificationChecklist) {
    // Guard for type safety; narrows `found` in this scope
    if (!found) {
      setToast({ open: true, msg: 'Case not available.', sev: 'error' });
      return;
    }
    const caseId = found.id;

    // Persist to cache (mock phase). Later replace with PUT /api/cases/:id/verification
    qc.setQueryData<{ items: CaseItem[] }>(['cases', 'mine'], (prev) => {
      if (!prev) return prev;
      const updated = prev.items.map((cs) =>
        cs.id === caseId ? { ...cs, verificationChecklist: next, updated_at: new Date().toISOString() } : cs
      );
      return { items: updated };
    });

    setToast({ open: true, msg: 'Verification saved (mock).', sev: 'success' });
  }

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      {/* Header */}
      <Card variant="outlined" sx={{ mb: 2 }}>
        <CardContent>
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack spacing={0.5}>
              <Typography variant="h6" fontWeight={700}>
                Case {found.id}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Candidate: {cand?.full_name || found.candidate_id}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip size="small" label={found.state} />
              <Chip
                size="small"
                color={new Date(found.sla_due_at).getTime() - Date.now() < 0 ? 'error' : 'default'}
                label={
                  new Date(found.sla_due_at).getTime() - Date.now() < 0
                    ? 'SLA Overdue'
                    : `SLA ${new Date(found.sla_due_at).toLocaleString()}`
                }
              />
              <Chip size="small" label={`Priority ${found.priority}`} />
            </Stack>
          </Stack>
          <Divider sx={{ mt: 1 }} />
        </CardContent>
      </Card>

      {/* Verification */}
      <VerificationPanel value={checklist} onSave={handleSaveVerification} />

      <Snackbar
        open={toast.open}
        autoHideDuration={2500}
        onClose={() => setToast((t) => ({ ...t, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={toast.sev} onClose={() => setToast((t) => ({ ...t, open: false }))}>
          {toast.msg}
        </Alert>
      </Snackbar>
    </Box>
  );
}
