import { http, HttpResponse } from 'msw';
import candidates from '@mocks/data/candidates.json';
import cases from '@mocks/data/cases.json';
import commsLog from '@mocks/data/comms_log.json';

export const handlers = [
  http.get('/api/candidates', () => {
    return HttpResponse.json({ items: candidates, total: (candidates as any[]).length }, { status: 200 });
  }),
  http.get('/api/cases', () => {
    return HttpResponse.json({ items: cases, total: (cases as any[]).length }, { status: 200 });
  }),
  http.get('/api/search/match', ({ request }) => {
    const url = new URL(request.url);
    const q = url.searchParams.get('q') || '';
    const alpha = Number(url.searchParams.get('alpha') || 0.5);
    const results = (candidates as any[]).slice(0, 12).map((c, i) => ({
      id: c.id,
      full_name: c.full_name,
      visa_status: c.visa_status,
      location: c.location,
      years_exp: c.years_exp,
      tech_stack: c.tech_stack,
      certifications: c.certifications,
      score: Math.round((1 - alpha) * 60 + alpha * 40 + (12 - i) * 2),
      why: q
        ? [`Matches keyword "${q}"`, `Overlaps with JD by ${(alpha * 100).toFixed(0)}%`]
        : ['Skill match: Java, AWS', 'Recent activity within 7 days'],
      last_note_summary: 'Spoke on Monday. Available in 2 weeks.',
      priority_bucket: c.bucket
    }));
    return HttpResponse.json({ results, total: results.length }, { status: 200 });
  }),
  http.post('/api/comms/send', async () => {
    const id = crypto.randomUUID();
    return HttpResponse.json({ messageId: id, status: 'Sent' }, { status: 200 });
  })
];

export default handlers;
