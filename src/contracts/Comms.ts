export type CommsSent = {
  id: string;
  candidate_id: string;
  subject: string;
  html_body: string;
  recipients: string[];
  cc?: string[];
  bcc?: string[];
  message_id?: string;
  status: 'Sent' | 'Failed';
  created_at: string;
};
