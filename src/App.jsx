import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  CircularProgress,
  Container,
  CssBaseline,
  IconButton,
  Link,
  Snackbar,
  ThemeProvider,
  Tooltip,
  Typography,
} from '@mui/material';
import DarkModeRounded from '@mui/icons-material/DarkModeRounded';
import LightModeRounded from '@mui/icons-material/LightModeRounded';
import { buildTheme } from './theme.js';
import { enrichItem, formatRelativeTime } from './game.js';
import MeepleLogo from './components/MeepleLogo.jsx';
import StatStrip from './components/StatStrip.jsx';
import CollectionPanel from './components/CollectionPanel.jsx';
import DetailsDrawer from './components/DetailsDrawer.jsx';

const MODE_KEY = 'bgg-shelf:mode';

function getStoredMode() {
  try {
    const stored = localStorage.getItem(MODE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage access errors.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

async function loadCollection() {
  if (new URLSearchParams(window.location.search).get('demo') === '1') {
    const { DEMO_ITEMS } = await import('./demoData.js');
    return { username: 'Demo', syncedAt: Date.now(), items: DEMO_ITEMS };
  }
  const response = await fetch('./collection.json', { cache: 'no-cache' });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  return { ...data, items: data.items.map(enrichItem) };
}

function Shelf() {
  const [collection, setCollection] = useState(null);
  const [failed, setFailed] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [snack, setSnack] = useState('');

  useEffect(() => {
    loadCollection()
      .then((data) => {
        setCollection(data);
        document.title = `${data.username}'s board games`;
      })
      .catch((error) => {
        console.error('Could not load collection.json', error);
        setFailed(true);
      });
  }, []);

  if (failed) {
    return (
      <Alert severity="error">
        The collection couldn&apos;t be loaded.
        {import.meta.env.DEV && (
          <>
            {' '}
            Run <code>npm run sync</code> to create it, or open{' '}
            <Link href="?demo=1">the demo shelf</Link>.
          </>
        )}
      </Alert>
    );
  }

  if (!collection) {
    return (
      <Box sx={{ py: 10, textAlign: 'center' }}>
        <CircularProgress aria-label="Loading collection" />
      </Box>
    );
  }

  const { username, syncedAt, items } = collection;

  return (
    <>
      <Typography variant="h2" component="h1" sx={{ wordBreak: 'break-word' }}>
        {username}&apos;s board games
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, mb: 3 }}>
        {items.length.toLocaleString('en-US')} items · updated{' '}
        {formatRelativeTime(syncedAt)}
      </Typography>

      <StatStrip items={items} />
      <Box sx={{ mt: 2 }}>
        <CollectionPanel
          items={items}
          username={username}
          onOpenDetails={setSelectedItem}
          onExported={() => setSnack('CSV downloaded')}
        />
      </Box>

      <DetailsDrawer item={selectedItem} onClose={() => setSelectedItem(null)} />
      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={4000}
        onClose={() => setSnack('')}
        message={snack}
      />
    </>
  );
}

export default function App() {
  const [mode, setMode] = useState(getStoredMode);
  const theme = useMemo(() => buildTheme(mode), [mode]);
  const nextMode = mode === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const toggleMode = () => {
    setMode(nextMode);
    try {
      localStorage.setItem(MODE_KEY, nextMode);
    } catch {
      // Ignore storage access errors.
    }
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="xl" sx={{ py: 3 }}>
        <Box
          component="header"
          sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}
        >
          <MeepleLogo size={34} />
          <Tooltip title={`Switch to ${nextMode} mode`}>
            <IconButton
              onClick={toggleMode}
              aria-label={`Switch to ${nextMode} mode`}
            >
              {mode === 'dark' ? <LightModeRounded /> : <DarkModeRounded />}
            </IconButton>
          </Tooltip>
        </Box>
        <main>
          <Shelf />
        </main>
        <Box component="footer" sx={{ mt: 4 }}>
          <Typography variant="caption" color="text.secondary">
            Data from{' '}
            <Link
              href="https://boardgamegeek.com"
              target="_blank"
              rel="noopener noreferrer"
              color="inherit"
            >
              BoardGameGeek
            </Link>
            . Not affiliated with BoardGameGeek.
          </Typography>
        </Box>
      </Container>
    </ThemeProvider>
  );
}
