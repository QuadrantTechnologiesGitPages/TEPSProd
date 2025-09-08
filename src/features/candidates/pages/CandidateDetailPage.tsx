import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Box, CircularProgress, Snackbar, Alert, Typography } from '@mui/material';
import CandidateForm from '@features/candidates/components/CandidateForm';

type MockCandidate = {
  id: string;
  full_name: string;
  visa_status?: string;
  location?: string;
  years_exp?: number;
  email?: string;
  phone?: string;
  // our mock doesn’t have linkedin—user will add it
  status?: string;
};

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export default function CandidateDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const qc = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['candidates', 'list'],
    queryFn: () => fetchJSON<{ items: MockCandidate[] }>('/api/candidates')
  });

  const [toast, setToast] = useState<{ open: boolean; msg: string; sev: 'success' | 'error' }>({
    open: false,
    msg: '',
    sev: 'success'
  });

  const found = useMemo(() => data?.items.find((c) => c.id === id), [data, id]);

  // Naive split of full name into first/last
  const [firstName, lastName] = useMemo(() => {
    const n = (found?.full_name || '').trim();
    if (!n) return ['', ''];
    const parts = n.split(' ');
    return [parts[0] || '', parts.slice(1).join(' ') || ''];
  }, [found]);

  // Map mock -> form initial values
  const initial = useMemo(
    () =>
      found
        ? {
            id: found.id,
            firstName,
            lastName,
            email: found.email || '',
            phone: found.phone || '',
            linkedIn: '', // mock lacks this; require user to add
            skills: [] as string[],
            experience: [] as string[],
            education: [] as string[],
            references: [] as string[],
            currentLocation: found.location || '',
            preferredLocations: [] as string[],
            visaStatus: found.visa_status || '',
            availability: '',
            expectedRate: undefined,
            actualRate: undefined,
            source: '',
            referrerId: '',
            status: (found.status as any) || 'Intake',
            verificationStatus: 'Unverified' as const
          }
        : undefined,
    [found, firstName, lastName]
  );

  async function handleSave(vals: any) {
    // Update React Query cache so the UI reflects changes immediately
    qc.setQueryData<{ items: MockCandidate[] }>(['candidates', 'list'], (prev) => {
      if (!prev) return prev;
      const next = prev.items.map((c) =>
        c.id === vals.id
          ? {
              ...c,
              full_name: `${vals.firstName} ${vals.lastName}`.trim(),
              email: vals.email || '',
              phone: vals.phone || '',
              visa_status: vals.visaStatus || c.visa_status,
              location: vals.currentLocation || c.location
            }
          : c
      );
      return { items: next, total: next.length };
    });
    setToast({ open: true, msg: 'Candidate saved (mock).', sev: 'success' });
  }

  async function handleAutoSave(vals: any) {
    // Same as save in this mock stage
    await handleSave(vals);
  }

  async function handleCheckDuplicate(args: { email?: string; phone?: string }) {
    const others = (data?.items || []).filter((c) => c.id !== id);
    const emailDup = args.email ? others.some((c) => c.email && c.email.toLowerCase() === args.email!.toLowerCase()) : false;
    const phoneDup = args.phone ? others.some((c) => c.phone && c.phone === args.phone) : false;
    return { email: emailDup, phone: phoneDup };
  }

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (isError || !found || !initial) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          Candidate not found or failed to load.
        </Alert>
        <Typography variant="body2" sx={{ cursor: 'pointer' }} onClick={() => nav('/candidates')}>
          Go back to Candidates
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 1100, mx: 'auto' }}>
      <CandidateForm
        initial={initial}
        onSave={handleSave}
        onAutoSave={handleAutoSave}
        onCheckDuplicate={handleCheckDuplicate}
      />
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
