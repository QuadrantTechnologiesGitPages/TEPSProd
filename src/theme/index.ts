import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#1F4ED6' },
    secondary: { main: '#2DB380' },
    warning: { main: '#F59E0B' },
    success: { main: '#16A34A' },
    info: { main: '#0284C7' }
  },
  shape: { borderRadius: 8 },
  typography: {
    fontSize: 14,
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 700 }
  }
});

export default theme;
