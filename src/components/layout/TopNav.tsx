import { AppBar, Toolbar, Typography } from '@mui/material';

export default function TopNav() {
  return (
    <AppBar position="static" color="default" elevation={0}>
      <Toolbar>
        <Typography variant="h6" sx={{ flex: 1 }}>
          TEPS Bench Sales
        </Typography>
      </Toolbar>
    </AppBar>
  );
}
