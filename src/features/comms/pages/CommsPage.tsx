import { Box } from '@mui/material';
import CommsEditor from '@features/comms/components/CommsEditor';

export default function CommsPage() {
  return (
    <Box sx={{ maxWidth: 900, mx: 'auto' }}>
      <CommsEditor candidateContext={{ recruiter_name: 'Aksh' }} />
    </Box>
  );
}
