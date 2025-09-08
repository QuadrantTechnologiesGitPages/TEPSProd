export type SearchFilters = {
  visa?: string[];
  location?: string[];
  skillsContains?: string[];
  certifications?: string[];
  bucket?: Array<'Quadrant' | 'Referrer' | 'External'>;
  yearsMin?: number;
  yearsMax?: number;
};

export type SearchResult = {
  id: string;
  full_name: string;
  visa_status: string;
  location: string;
  years_exp: number;
  tech_stack: string[];
  certifications: string[];
  score: number;
  why: string[];
  last_note_summary?: string;
  priority_bucket: 'Quadrant' | 'Referrer' | 'External';
};

export type SearchResponse = { results: SearchResult[]; total: number };
