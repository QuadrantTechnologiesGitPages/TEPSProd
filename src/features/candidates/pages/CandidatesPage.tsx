import { useQuery } from '@tanstack/react-query';
import { DataGrid, GridColDef } from '@mui/x-data-grid';

const columns: GridColDef[] = [
  { field: 'full_name', headerName: 'Name', flex: 1 },
  { field: 'visa_status', headerName: 'Visa', width: 150 },
  { field: 'location', headerName: 'Location', width: 180 },
  { field: 'years_exp', headerName: 'Years', width: 90 },
  { field: 'bucket', headerName: 'Bucket', width: 140 },
  { field: 'updated_at', headerName: 'Updated', width: 200 }
];

export default function CandidatesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['candidates', 'list'],
    queryFn: async () => {
      const res = await fetch('/api/candidates');
      return res.json() as Promise<{ items: any[] }>;
    }
  });

  return (
    <div style={{ height: 520, width: '100%' }}>
      <DataGrid rows={data?.items || []} columns={columns} loading={isLoading} getRowId={r => r.id} />
    </div>
  );
}
