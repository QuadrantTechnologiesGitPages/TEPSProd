export type Case = {
  id: string;
  candidate_id: string;
  state: 'Intake' | 'Qualifying' | 'ReadyToSubmit' | 'Submitted';
  sla_due_at: string;
  priority: 'Low' | 'Med' | 'High';
  owner: string;
  created_at: string;
  updated_at: string;
};
