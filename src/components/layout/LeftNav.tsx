import { Box, List, ListItemButton, ListItemText } from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';

const items = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'Search', to: '/search' },
  { label: 'Candidates', to: '/candidates' },
  { label: 'Comms', to: '/comms' },
  { label: 'Audit', to: '/audit' }
];

export default function LeftNav() {
  const nav = useNavigate();
  const loc = useLocation();

  return (
    <Box sx={{ width: 220, borderRight: '1px solid #eee', height: '100vh' }}>
      <List>
        {items.map(i => (
          <ListItemButton key={i.to} selected={loc.pathname.startsWith(i.to)} onClick={() => nav(i.to)}>
            <ListItemText primary={i.label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );
}
