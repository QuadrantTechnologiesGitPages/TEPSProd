import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Tooltip,
  Typography,
  Alert,
  MenuItem
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { z } from 'zod';
import { useForm, Controller, FormProvider } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Autocomplete from '@mui/material/Autocomplete';

/* ---------- Fixed, concrete TS type ---------- */
const STATUS_OPTIONS = [
  'Intake',
  'Verification Pending',
  'Verification In Progress',
  'Verified',
  'Searching',
  'Shortlisted',
  'Submitted',
  'On Hold',
  'Placed'
] as const;

const VERIFICATION_OPTIONS = ['Unverified', 'InProgress', 'Verified'] as const;

type CandidateFormValues = {
  id?: string;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  linkedIn: string;
  skills: string[];
  experience: string[];
  education: string[];
  references: string[];
  currentLocation: string;
  preferredLocations: string[];
  visaStatus: string;
  availability?: string;
  expectedRate?: number;
  actualRate?: number;
  source?: string;
  referrerId?: string;
  status: (typeof STATUS_OPTIONS)[number];
  verificationStatus: (typeof VERIFICATION_OPTIONS)[number];
};

/* ---------- Zod schema aligned to the TS type ---------- */
const CandidateSchema = z
  .object({
    id: z.string().optional(),
    firstName: z.string().min(1, 'First name is required'),
    lastName: z.string().min(1, 'Last name is required'),
    email: z.string().email('Invalid email').optional().or(z.literal('')),
    phone: z.string().optional(),
    linkedIn: z
      .string()
      .url('LinkedIn must be a valid URL')
      .regex(/linkedin\.com/i, 'Must be a LinkedIn URL')
      .min(1, 'LinkedIn is required'),
    skills: z.array(z.string()).min(1, 'Add at least one skill'),
    experience: z.array(z.string()).min(1, 'Add at least one experience bullet'),
    education: z.array(z.string()).default([]),            // concrete arrays
    references: z.array(z.string()).default([]),
    currentLocation: z.string().min(1, 'Current location is required'),
    preferredLocations: z.array(z.string()).default([]),
    visaStatus: z.string().min(1, 'Visa status is required'),
    availability: z.string().optional(),
    // parse number inputs safely
    expectedRate: z
      .preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().optional()),
    actualRate: z
      .preprocess((v) => (v === '' || v == null ? undefined : Number(v)), z.number().optional()),
    source: z.string().optional(),
    referrerId: z.string().optional(),
    status: z.enum(STATUS_OPTIONS).default('Intake'),
    verificationStatus: z.enum(VERIFICATION_OPTIONS).default('Unverified')
  })
  .refine(
    (v) => (v.expectedRate == null || v.actualRate == null ? true : v.actualRate <= v.expectedRate),
    { message: 'Actual rate cannot exceed expected rate', path: ['actualRate'] }
  );

/* ---------- Props ---------- */
export type CandidateFormProps = {
  initial?: Partial<CandidateFormValues>;
  onSave: (values: CandidateFormValues) => Promise<void> | void;
  onCancel?: () => void;
  onAutoSave?: (values: CandidateFormValues) => Promise<void> | void;
  onCheckDuplicate?: (args: { email?: string; phone?: string }) => Promise<{ email?: boolean; phone?: boolean }>;
  readOnly?: boolean;
};

const VISA_OPTIONS = [
  'US Citizen',
  'US GC',
  'H1B',
  'TN',
  'Open Work Permit',
  'PR - Canada',
  'Citizen - Canada',
  'Other'
];

export default function CandidateForm({
  initial,
  onSave,
  onCancel,
  onAutoSave,
  onCheckDuplicate,
  readOnly
}: CandidateFormProps) {
  const defaultValues: CandidateFormValues = useMemo(
    () => ({
      id: initial?.id,
      firstName: initial?.firstName ?? '',
      lastName: initial?.lastName ?? '',
      email: initial?.email ?? '',
      phone: initial?.phone ?? '',
      linkedIn: initial?.linkedIn ?? '',
      skills: initial?.skills ?? [],
      experience: initial?.experience ?? [],
      education: initial?.education ?? [],
      references: initial?.references ?? [],
      currentLocation: initial?.currentLocation ?? '',
      preferredLocations: initial?.preferredLocations ?? [],
      visaStatus: initial?.visaStatus ?? '',
      availability: initial?.availability ?? '',
      expectedRate: initial?.expectedRate,
      actualRate: initial?.actualRate,
      source: initial?.source ?? '',
      referrerId: initial?.referrerId ?? '',
      status: initial?.status ?? 'Intake',
      verificationStatus: initial?.verificationStatus ?? 'Unverified'
    }),
    [initial]
  );

  const methods = useForm<CandidateFormValues>({
    mode: 'onChange',
    resolver: zodResolver(CandidateSchema) as any, // keep moving if minor version skew exists
    defaultValues
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isDirty, dirtyFields, isSubmitting },
    watch,
    reset,
    getValues
  } = methods;

  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const [dupWarning, setDupWarning] = useState<{ email?: boolean; phone?: boolean }>({});
  const autosaveTimer = useRef<number | null>(null);

  // Duplicate detection on blur
  useEffect(() => {
    if (!onCheckDuplicate) return;
    const sub = watch(async (values, { name, type }) => {
      if (type !== 'blur') return;
      if (name === 'email' || name === 'phone') {
        const res = await onCheckDuplicate({ email: values.email || undefined, phone: values.phone || undefined });
        setDupWarning(res || {});
      }
    });
    return () => sub.unsubscribe();
  }, [onCheckDuplicate, watch]);

  // Autosave every 30s
  useEffect(() => {
    if (!onAutoSave) return;
    if (autosaveTimer.current) window.clearInterval(autosaveTimer.current);
    autosaveTimer.current = window.setInterval(async () => {
      if (isDirty) {
        const vals = getValues();
        await onAutoSave(vals);
        setLastSavedAt(new Date());
      }
    }, 30_000) as any;
    return () => {
      if (autosaveTimer.current) window.clearInterval(autosaveTimer.current);
    };
  }, [isDirty, onAutoSave, getValues]);

  const onSubmit = async (vals: CandidateFormValues) => {
    await onSave(vals);
    setLastSavedAt(new Date());
    reset(vals, { keepDirty: false, keepTouched: true });
  };

  const ro = !!readOnly;

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2}>
          {/* Header */}
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Stack spacing={0.5}>
              <Typography variant="h6" fontWeight={700}>
                {defaultValues.firstName || defaultValues.lastName ? 'Edit Candidate' : 'New Candidate'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {isDirty ? <strong>Unsaved changes</strong> : lastSavedAt ? <>Saved at {lastSavedAt.toLocaleTimeString()}</> : <>No changes</>}
              </Typography>
            </Stack>
            <Stack direction="row" spacing={1}>
              {onCancel && (
                <Button variant="text" onClick={onCancel} disabled={isSubmitting}>
                  Cancel
                </Button>
              )}
              <Button variant="contained" type="submit" disabled={isSubmitting || ro}>
                {isSubmitting ? 'Saving…' : 'Save'}
              </Button>
            </Stack>
          </Stack>

          {/* Duplicate warnings */}
          {(dupWarning.email || dupWarning.phone) && (
            <Alert severity="warning">
              {dupWarning.email && 'Email already exists. '}
              {dupWarning.phone && 'Phone already exists. '}
              Please verify to avoid duplicates.
            </Alert>
          )}

          <Card variant="outlined">
            <CardContent>
              {/* Responsive form layout without MUI Grid */}
              <Box
                sx={{
                  display: 'grid',
                  gap: 2,
                  gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }
                }}
              >
                {/* Identity */}
                <Controller
                  name="firstName"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="First Name"
                      fullWidth
                      required
                      disabled={ro}
                      error={!!errors.firstName}
                      helperText={errors.firstName?.message}
                    />
                  )}
                />
                <Controller
                  name="lastName"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Last Name"
                      fullWidth
                      required
                      disabled={ro}
                      error={!!errors.lastName}
                      helperText={errors.lastName?.message}
                    />
                  )}
                />

                <Controller
                  name="email"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="email"
                      label="Email"
                      fullWidth
                      disabled={ro}
                      error={!!errors.email}
                      helperText={errors.email?.message}
                      onBlur={field.onBlur}
                    />
                  )}
                />
                <Controller
                  name="phone"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Phone"
                      fullWidth
                      disabled={ro}
                      error={!!errors.phone}
                      helperText={errors.phone?.message}
                      onBlur={field.onBlur}
                    />
                  )}
                />

                <Box sx={{ gridColumn: { xs: 'auto', md: '1 / -1' } }}>
                  <Controller
                    name="linkedIn"
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label="LinkedIn URL"
                        fullWidth
                        required
                        disabled={ro}
                        error={!!errors.linkedIn}
                        helperText={errors.linkedIn?.message}
                        InputProps={{
                          endAdornment: field.value ? (
                            <InputAdornment position="end">
                              <Tooltip title="Open profile">
                                <IconButton
                                  size="small"
                                  edge="end"
                                  onClick={() => window.open(field.value, '_blank', 'noopener')}
                                >
                                  <OpenInNewIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </InputAdornment>
                          ) : undefined
                        }}
                      />
                    )}
                  />
                </Box>

                <Controller
                  name="visaStatus"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      select
                      label="Visa Status"
                      fullWidth
                      required
                      disabled={ro}
                      error={!!errors.visaStatus}
                      helperText={errors.visaStatus?.message}
                    >
                      {VISA_OPTIONS.map((v) => (
                        <MenuItem key={v} value={v}>
                          {v}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
                <Controller
                  name="currentLocation"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Current Location"
                      fullWidth
                      required
                      disabled={ro}
                      error={!!errors.currentLocation}
                      helperText={errors.currentLocation?.message}
                    />
                  )}
                />

                <Controller
                  name="preferredLocations"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={[]}
                      value={field.value ?? []}
                      onChange={(_, val) => field.onChange(val)}
                      renderTags={(value: readonly string[], getTagProps) =>
                        value.map((option: string, index: number) => (
                          <Chip variant="outlined" label={option} {...getTagProps({ index })} key={option} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField {...params} label="Preferred Locations" placeholder="Add location" disabled={ro} />
                      )}
                    />
                  )}
                />
                <Controller
                  name="skills"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={[]}
                      value={field.value ?? []}
                      onChange={(_, val) => field.onChange(val)}
                      renderTags={(value: readonly string[], getTagProps) =>
                        value.map((option: string, index: number) => (
                          <Chip variant="outlined" label={option} {...getTagProps({ index })} key={option} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Skills"
                          required
                          error={!!errors.skills}
                          helperText={errors.skills?.message}
                          placeholder="Add skill"
                          disabled={ro}
                        />
                      )}
                    />
                  )}
                />

                <Controller
                  name="experience"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={[]}
                      value={field.value ?? []}
                      onChange={(_, val) => field.onChange(val)}
                      renderTags={(value: readonly string[], getTagProps) =>
                        value.map((option: string, index: number) => (
                          <Chip variant="outlined" label={option} {...getTagProps({ index })} key={option + index} />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Experience Bullets"
                          required
                          error={!!errors.experience}
                          helperText={errors.experience?.message}
                          placeholder="e.g., Built REST APIs in Java/Spring"
                          disabled={ro}
                        />
                      )}
                    />
                  )}
                />

                <Controller
                  name="education"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={[]}
                      value={field.value ?? []}
                      onChange={(_, val) => field.onChange(val)}
                      renderInput={(params) => (
                        <TextField {...params} label="Education" placeholder="e.g., B.Tech, CS" disabled={ro} />
                      )}
                    />
                  )}
                />
                <Controller
                  name="references"
                  control={control}
                  render={({ field }) => (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={[]}
                      value={field.value ?? []}
                      onChange={(_, val) => field.onChange(val)}
                      renderInput={(params) => (
                        <TextField {...params} label="References" placeholder="Add reference" disabled={ro} />
                      )}
                    />
                  )}
                />

                <Controller
                  name="availability"
                  control={control}
                  render={({ field }) => <TextField {...field} label="Availability" fullWidth disabled={ro} />}
                />
                <Controller
                  name="expectedRate"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Expected Rate"
                      type="number"
                      fullWidth
                      disabled={ro}
                      error={!!errors.expectedRate}
                      helperText={errors.expectedRate?.message}
                      InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                    />
                  )}
                />
                <Controller
                  name="actualRate"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label="Actual Rate"
                      type="number"
                      fullWidth
                      disabled={ro}
                      error={!!errors.actualRate}
                      helperText={errors.actualRate?.message}
                      InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                    />
                  )}
                />

                <Controller
                  name="source"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label="Source" fullWidth disabled={ro} placeholder="Referral, Career page…" />
                  )}
                />
                <Controller
                  name="referrerId"
                  control={control}
                  render={({ field }) => <TextField {...field} label="Referrer ID" fullWidth disabled={ro} />}
                />

                <Controller
                  name="status"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} select label="Status" fullWidth disabled={ro}>
                      {STATUS_OPTIONS.map((s) => (
                        <MenuItem key={s} value={s}>
                          {s}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
                <Controller
                  name="verificationStatus"
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} select label="Verification Status" fullWidth disabled={ro}>
                      {VERIFICATION_OPTIONS.map((s) => (
                        <MenuItem key={s} value={s}>
                          {s}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Box>
            </CardContent>
          </Card>

          {/* Change tracking summary */}
          {Object.keys(dirtyFields).length > 0 && (
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle2" gutterBottom>
                  Change Summary
                </Typography>
                <Divider sx={{ mb: 1 }} />
                <Box component="ul" sx={{ pl: 3, mb: 0 }}>
                  {Object.keys(dirtyFields).map((k) => (
                    <li key={k}>
                      <Typography variant="body2">{k} updated</Typography>
                    </li>
                  ))}
                </Box>
              </CardContent>
            </Card>
          )}
        </Stack>
      </form>
    </FormProvider>
  );
}
