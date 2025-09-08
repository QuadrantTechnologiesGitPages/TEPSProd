import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import TopNav from '@components/layout/TopNav';
import LeftNav from '@components/layout/LeftNav';

export default function AppShell() {
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <LeftNav />
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <TopNav />
        <Box component="main" sx={{ p: 2 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}
