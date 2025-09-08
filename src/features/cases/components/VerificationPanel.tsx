import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  TextField,
  Tooltip,
  Typography,
  Box
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { z } from 'zod';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

export type VerificationChecklist = {
  linkedInVerified: boolean;
  educationVerified: boolean;
  experienceVerified: boolean;
  referencesChecked: boolean;
  verifiedBy?: string;
  verificationNotes?: string;
  timestamps?: {
    linkedInVerifiedAt?: string;
    educationVerifiedAt?: string;
    experienceVerifiedAt?: string;
    referencesCheckedAt?: string;
  };
  attachments?: { id: string; name: string; size: number }[];
};

export type VerificationPanelProps = {
  value?: VerificationChecklist;
  onSave: (next: VerificationChecklist) => Promise<void> | void;
  readOnly?: boolean;
};

const Schema = z.object({
  linkedInVerified: z.boolean().default(false),
  educationVerified: z.boolean().default(false),
  experienceVerified: z.boolean().default(false),
  referencesChecked: z.boolean().default(false),
  verifiedBy: z.string().optional(),
  verificationNotes: z.string().optional()
});
type FormValues = z.infer<typeof Schema>;

type Attachment = { id: string; name: string; size: number };

function nowISO() {
  return new Date().toISOString();
}
function rollupStatus(v: VerificationChecklist | undefined) {
  if (!v) return { label: 'Unverified', color: 'default' as const };
  const flags = [v.linkedInVerified, v.educationVerified, v.experienceVerified, v.referencesChecked];
  const done = flags.filter(Boolean).length;
  if (done === 0) return { label: 'Unverified', color: 'default' as const };
  if (done < flags.length) return { label: 'In Progress', color: 'warning' as const };
  return { label: 'Verified', color: 'success' as const };
}

export default function VerificationPanel({ value, onSave, readOnly }: VerificationPanelProps) {
  const [attachments, setAttachments] = useState<Attachment[]>(value?.attachments ?? []);
  const [timestamps, setTimestamps] = useState<NonNullable<VerificationChecklist['timestamps']>>(
    value?.timestamps ?? {}
  );

  const { control, handleSubmit, watch } = useForm<FormValues>({
    resolver: zodResolver(Schema) as any, // safe cast to avoid RHF/resolvers minor type skews
    mode: 'onChange',
    defaultValues: {
      linkedInVerified: value?.linkedInVerified ?? false,
      educationVerified: value?.educationVerified ?? false,
      experienceVerified: value?.experienceVerified ?? false,
      referencesChecked: value?.referencesChecked ?? false,
      verifiedBy: value?.verifiedBy ?? '',
      verificationNotes: value?.verificationNotes ?? ''
    }
  });

  // Auto-timestamp when a box flips true
  const prior = useRef<FormValues | null>(null);
  const all = watch();
  useEffect(() => {
    const p = prior.current;
    const n = all;
    const updated = { ...timestamps };
    if (p && !p.linkedInVerified && n.linkedInVerified && !updated.linkedInVerifiedAt) updated.linkedInVerifiedAt = nowISO();
    if (p && !p.educationVerified && n.educationVerified && !updated.educationVerifiedAt) updated.educationVerifiedAt = nowISO();
    if (p && !p.experienceVerified && n.experienceVerified && !updated.experienceVerifiedAt) updated.experienceVerifiedAt = nowISO();
    if (p && !p.referencesChecked && n.referencesChecked && !updated.referencesCheckedAt) updated.referencesCheckedAt = nowISO();
    if (JSON.stringify(updated) !== JSON.stringify(timestamps)) setTimestamps(updated);
    prior.current = n;
  }, [all, timestamps]);

  const status = useMemo(() => rollupStatus({ ...all, timestamps, attachments }), [all, timestamps, attachments]);

  function onFilesSelected(files: FileList | null) {
    if (!files || readOnly) return;
    const next: Attachment[] = Array.from(files).map((f) => ({
      id: (crypto as any).randomUUID ? (crypto as any).randomUUID() : `${Date.now()}-${Math.random()}`,
      name: f.name,
      size: f.size
    }));
    setAttachments((prev) => [...prev, ...next]);
  }
  function removeAttachment(id: string) {
    if (readOnly) return;
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  }

  async function submit(values: FormValues) {
    const payload: VerificationChecklist = { ...values, timestamps, attachments };
    await onSave(payload);
  }

  const disabled = !!readOnly;

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Stack spacing={0.25}>
            <Typography variant="subtitle1" fontWeight={700}>
              Verification Checklist
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Track proofs, notes, and who verified. Timestamps are set automatically.
            </Typography>
          </Stack>
          <Chip color={status.color as any} label={status.label} />
        </Stack>

        <Divider sx={{ mb: 2 }} />

        <form onSubmit={handleSubmit(submit)} noValidate>
          {/* Responsive two-column layout without Grid */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 2
            }}
          >
            {/* LinkedIn */}
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Controller
                  name="linkedInVerified"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      {...field}
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={disabled}
                    />
                  )}
                />
                <Typography>LinkedIn profile verified</Typography>
              </Stack>
              {timestamps.linkedInVerifiedAt && (
                <Typography variant="caption" color="text.secondary">
                  Verified at {new Date(timestamps.linkedInVerifiedAt).toLocaleString()}
                </Typography>
              )}
            </Box>

            {/* Education */}
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Controller
                  name="educationVerified"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      {...field}
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={disabled}
                    />
                  )}
                />
                <Typography>Education verified</Typography>
              </Stack>
              {timestamps.educationVerifiedAt && (
                <Typography variant="caption" color="text.secondary">
                  Verified at {new Date(timestamps.educationVerifiedAt).toLocaleString()}
                </Typography>
              )}
            </Box>

            {/* Experience */}
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Controller
                  name="experienceVerified"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      {...field}
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={disabled}
                    />
                  )}
                />
                <Typography>Experience verified</Typography>
              </Stack>
              {timestamps.experienceVerifiedAt && (
                <Typography variant="caption" color="text.secondary">
                  Verified at {new Date(timestamps.experienceVerifiedAt).toLocaleString()}
                </Typography>
              )}
            </Box>

            {/* References */}
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Controller
                  name="referencesChecked"
                  control={control}
                  render={({ field }) => (
                    <Checkbox
                      {...field}
                      checked={field.value}
                      onChange={(e) => field.onChange(e.target.checked)}
                      disabled={disabled}
                    />
                  )}
                />
                <Typography>References checked</Typography>
              </Stack>
              {timestamps.referencesCheckedAt && (
                <Typography variant="caption" color="text.secondary">
                  Verified at {new Date(timestamps.referencesCheckedAt).toLocaleString()}
                </Typography>
              )}
            </Box>

            {/* Verified By */}
            <Box>
              <Controller
                name="verifiedBy"
                control={control}
                render={({ field }) => <TextField {...field} label="Verified By" fullWidth disabled={disabled} />}
              />
            </Box>

            {/* Notes (spans two columns) */}
            <Box sx={{ gridColumn: { xs: 'auto', md: '1 / -1' } }}>
              <Controller
                name="verificationNotes"
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    label="Verification Notes"
                    fullWidth
                    multiline
                    minRows={3}
                    placeholder="Add details (e.g., who you spoke with, dates, discrepancies)"
                    disabled={disabled}
                  />
                )}
              />
            </Box>

            {/* Attachments (spans two columns) */}
            <Box sx={{ gridColumn: { xs: 'auto', md: '1 / -1' } }}>
              <Stack spacing={1}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Tooltip title={disabled ? 'Read-only' : 'Attach proof documents (PDF, PNG, JPG)'}>
                    <span>
                      <Button
                        component="label"
                        variant="outlined"
                        size="small"
                        startIcon={<UploadFileIcon />}
                        disabled={disabled}
                      >
                        Upload
                        <input
                          hidden
                          multiple
                          type="file"
                          accept=".pdf,.png,.jpg,.jpeg"
                          onChange={(e) => onFilesSelected(e.target.files)}
                        />
                      </Button>
                    </span>
                  </Tooltip>
                  <Typography variant="body2" color="text.secondary">
                    {attachments.length} attachment{attachments.length === 1 ? '' : 's'}
                  </Typography>
                </Stack>

                <Card variant="outlined">
                  <List dense>
                    {attachments.length === 0 && (
                      <ListItem>
                        <ListItemText primary="No attachments added." />
                      </ListItem>
                    )}
                    {attachments.map((a) => (
                      <ListItem
                        key={a.id}
                        divider
                        secondaryAction={
                          !disabled ? (
                            <IconButton edge="end" onClick={() => removeAttachment(a.id)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          ) : undefined
                        }
                      >
                        <ListItemText primary={a.name} secondary={`${(a.size / 1024).toFixed(1)} KB`} />
                      </ListItem>
                    ))}
                  </List>
                </Card>
              </Stack>
            </Box>
          </Box>

          <Divider sx={{ my: 2 }} />

          <Stack direction="row" spacing={1} justifyContent="flex-end">
            <Button type="submit" variant="contained" disabled={disabled}>
              Save Verification
            </Button>
          </Stack>
        </form>
      </CardContent>
    </Card>
  );
}
