import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography
} from '@mui/material';

type Channel = 'email' | 'sms' | 'whatsapp';

export type CommsEditorProps = {
  defaultChannel?: Channel;
  defaultRecipients?: string[];
  defaultCc?: string[];
  defaultBcc?: string[];
  defaultSubject?: string;
  defaultBody?: string;
  candidateContext?: {
    candidate_name?: string;
    role?: string;
    availability?: string;
    recruiter_name?: string;
  };
  onSent?: (info: { messageId?: string; channel: Channel }) => void;
};

const TOKENS = ['{candidate_name}', '{role}', '{availability}', '{recruiter_name}'] as const;
const TONES = ['Neutral', 'Empathetic', 'Assertive'] as const;

const TEMPLATES: Array<{ id: string; name: string; subject: string; body: string }> = [
  {
    id: 'intro',
    name: 'Intro / Availability',
    subject: '{candidate_name} — quick intro and availability',
    body:
      'Hello,\n\nI’d like to introduce {candidate_name} for the {role} opportunity. Availability: {availability}.\nHappy to share a tailored profile or arrange a quick call.\n\nRegards,\n{recruiter_name}'
  },
  {
    id: 'followup',
    name: 'Follow-up',
    subject: 'Following up: {candidate_name} for {role}',
    body:
      'Hello,\n\nChecking in on {candidate_name} for the {role} role. Availability remains {availability}.\nLet me know if you need a targeted summary or references.\n\nBest,\n{recruiter_name}'
  },
  {
    id: 'submission',
    name: 'Submission',
    subject: 'Submission: {candidate_name} — {role}',
    body:
      'Hello,\n\nSubmitting {candidate_name} for {role}. Attached: resume, summary, and verification notes. Availability: {availability}.\nKindly confirm receipt.\n\nThanks,\n{recruiter_name}'
  }
];

function applyTokens(text: string, ctx?: CommsEditorProps['candidateContext']) {
  if (!ctx) return text;
  return text
    .replaceAll('{candidate_name}', ctx.candidate_name ?? '{candidate_name}')
    .replaceAll('{role}', ctx.role ?? '{role}')
    .replaceAll('{availability}', ctx.availability ?? '{availability}')
    .replaceAll('{recruiter_name}', ctx.recruiter_name ?? '{recruiter_name}');
}

function rephrase(body: string, tone: (typeof TONES)[number]): string {
  const lines = body.split('\n').map((l) => l.trimEnd());
  switch (tone) {
    case 'Empathetic':
      return lines
        .map((l) =>
          l
            .replace(/^Hello,?$/i, 'Hello, and hope you’re doing well,')
            .replace(/\bChecking in\b/i, 'Gently checking in')
            .replace(/\bAttached: /i, 'I’ve included ')
        )
        .join('\n');
    case 'Assertive':
      return lines
        .map((l) =>
          l
            .replace(/\bI’d like to\b/gi, 'I am submitting')
            .replace(/\bHappy to\b/gi, 'Please')
            .replace(/\bChecking in\b/gi, 'Following up')
        )
        .join('\n');
    default:
      return body;
  }
}

function isValidEmail(addr: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr);
}

function parseList(value: string): string[] {
  return value
    .split(/[,\s;]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function CommsEditor({
  defaultChannel = 'email',
  defaultRecipients = [],
  defaultCc = [],
  defaultBcc = [],
  defaultSubject = '',
  defaultBody = '',
  candidateContext,
  onSent
}: CommsEditorProps) {
  const [channel, setChannel] = useState<Channel>(defaultChannel);
  const [to, setTo] = useState<string>(defaultRecipients.join(', '));
  const [cc, setCc] = useState<string>(defaultCc.join(', '));
  const [bcc, setBcc] = useState<string>(defaultBcc.join(', '));
  const [subject, setSubject] = useState<string>(defaultSubject);
  const [body, setBody] = useState<string>(defaultBody);
  const [tone, setTone] = useState<(typeof TONES)[number]>('Neutral');
  const [templateId, setTemplateId] = useState<string>('');
  const [err, setErr] = useState<string>('');
  const [snack, setSnack] = useState<{ open: boolean; msg: string; sev: 'success' | 'error' }>({
    open: false,
    msg: '',
    sev: 'success'
  });

  const smsCharCount = useMemo(() => body.length, [body]);

  useEffect(() => {
    if (!templateId) return;
    const t = TEMPLATES.find((x) => x.id === templateId)!;
    setSubject(applyTokens(t.subject, candidateContext));
    setBody(applyTokens(t.body, candidateContext));
  }, [templateId, candidateContext]);

  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  function insertToken(tok: (typeof TOKENS)[number]) {
    const textarea = bodyRef.current;
    if (textarea && textarea.selectionStart != null) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd ?? start;
      const next = body.slice(0, start) + tok + body.slice(end);
      setBody(next);
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(start + tok.length, start + tok.length);
      });
    } else {
      setBody((b) => (b ? b + ' ' + tok : tok));
    }
  }

  function validate(): boolean {
    setErr('');
    const toList = parseList(to);

    if (channel === 'email') {
      if (toList.length === 0) {
        setErr('Recipient is required.');
        return false;
      }
      const invalid = toList.filter((e) => !isValidEmail(e));
      if (invalid.length > 0) {
        setErr(`Invalid email: ${invalid[0]}`);
        return false;
      }
      if (!subject.trim()) {
        setErr('Subject is required for email.');
        return false;
      }
    } else {
      if (!body.trim()) {
        setErr('Message body is required.');
        return false;
      }
    }

    return true;
  }

  async function send() {
    if (!validate()) return;
    try {
      const payload = {
        channel,
        recipients: parseList(to),
        cc: parseList(cc),
        bcc: parseList(bcc),
        subject: subject || undefined,
        html_body: body.replace(/\n/g, '<br/>')
      };
      const res = await fetch('/api/comms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      const data = (await res.json()) as { messageId?: string; status: string };
      setSnack({ open: true, msg: 'Message sent.', sev: 'success' });
      onSent?.({ messageId: data.messageId, channel });
    } catch (e: any) {
      setSnack({ open: true, msg: `Send failed: ${e?.message || e}`, sev: 'error' });
    }
  }

  function onToneChange(_: unknown, next: (typeof TONES)[number] | null) {
    if (!next) return;
    setTone(next);
    setBody((b) => rephrase(b, next));
  }

  return (
    <Card variant="outlined">
      <CardContent>
        {/* Header */}
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Communication
          </Typography>
          <FormControl size="small" sx={{ minWidth: 160 }}>
            <InputLabel id="channel-label">Channel</InputLabel>
            <Select
              labelId="channel-label"
              label="Channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value as Channel)}
            >
              <MenuItem value="email">Email</MenuItem>
              <MenuItem value="sms">SMS</MenuItem>
              <MenuItem value="whatsapp">WhatsApp</MenuItem>
            </Select>
            <FormHelperText>
              {channel === 'email'
                ? 'Use subject and recipients.'
                : channel === 'sms'
                ? `Approx. ${Math.ceil(smsCharCount / 160)} SMS segment(s)`
                : 'International formats apply for WhatsApp.'}
            </FormHelperText>
          </FormControl>
        </Stack>

        <Divider sx={{ mb: 2 }} />

        {/* Addressing (email only) */}
        {channel === 'email' && (
          <Stack spacing={1.5} sx={{ mb: 2 }}>
            <TextField
              label="To"
              placeholder="comma, space, or semicolon separated"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              fullWidth
            />
            <TextField label="CC" value={cc} onChange={(e) => setCc(e.target.value)} fullWidth />
            <TextField label="BCC" value={bcc} onChange={(e) => setBcc(e.target.value)} fullWidth />
            <TextField label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} fullWidth />
          </Stack>
        )}

        {/* Templates + tokens + tone */}
        <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 1 }}>
          <FormControl size="small" sx={{ minWidth: 260 }}>
            <InputLabel id="template-label">Template</InputLabel>
            <Select
              labelId="template-label"
              label="Template"
              value={templateId}
              onChange={(e) => setTemplateId(e.target.value)}
            >
              <MenuItem value="">None</MenuItem>
              {TEMPLATES.map((t) => (
                <MenuItem key={t.id} value={t.id}>
                  {t.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <ToggleButtonGroup size="small" value={tone} exclusive onChange={onToneChange}>
            {TONES.map((t) => (
              <ToggleButton key={t} value={t}>
                {t}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            {TOKENS.map((t) => (
              <Chip key={t} label={t} onClick={() => insertToken(t)} />
            ))}
          </Stack>
        </Stack>

        {/* Body */}
        <TextField
          inputRef={bodyRef}
          label={channel === 'email' ? 'Message Body' : 'Message'}
          placeholder={
            channel === 'email'
              ? 'Write your message. Use tokens like {candidate_name}.'
              : 'Short message for SMS/WhatsApp.'
          }
          value={body}
          onChange={(e) => setBody(e.target.value)}
          fullWidth
          multiline
          minRows={8}
        />

        {err && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            {err}
          </Alert>
        )}

        <Divider sx={{ my: 2 }} />

        <Stack direction="row" spacing={1} justifyContent="flex-end">
          <Button variant="outlined" onClick={() => setBody('')}>
            Clear
          </Button>
          <Button variant="contained" onClick={send}>
            Send
          </Button>
        </Stack>

        <Snackbar
          open={snack.open}
          autoHideDuration={2500}
          onClose={() => setSnack((s) => ({ ...s, open: false }))}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert severity={snack.sev} onClose={() => setSnack((s) => ({ ...s, open: false }))}>
            {snack.msg}
          </Alert>
        </Snackbar>
      </CardContent>
    </Card>
  );
}
