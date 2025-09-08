export type Candidate = {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  visa_status: string;
  location: string;
  years_exp: number;
  tech_stack: string[];
  certifications: string[];
  bucket: 'Quadrant' | 'Referrer' | 'External';
  status: string;
  owner?: string;
  updated_at: string;
  created_at: string;
};
