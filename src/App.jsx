import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  IconButton,
  InputAdornment,
  LinearProgress,
  Link,
  Paper,
  Snackbar,
  Stack,
  TextField,
  ThemeProvider,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';
import DarkModeRounded from '@mui/icons-material/DarkModeRounded';
import LightModeRounded from '@mui/icons-material/LightModeRounded';
import KeyRounded from '@mui/icons-material/KeyRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import ContentCopyRounded from '@mui/icons-material/ContentCopyRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import { buildTheme } from './theme.js';
import {
  BggError,
  fetchCollectionXml,
  normalizeUsername,
  parseCollectionXml,
  readCache,
  writeCache,
} from './bgg.js';
import { enrichItem, formatRelativeTime } from './game.js';
import { DEMO_ITEMS } from './demoData.js';
import MeepleLogo, { MeepleMark } from './components/MeepleLogo.jsx';
import StatStrip from './components/StatStrip.jsx';
import CollectionPanel from './components/CollectionPanel.jsx';
import TokenDialog from './components/TokenDialog.jsx';
import DetailsDrawer from './components/DetailsDrawer.jsx';

const MODE_KEY = 'bgg-shelf:mode';
const TOKEN_KEY = 'bgg-shelf:token';
const LAST_USER_KEY = 'bgg-shelf:last-user';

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

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function getLastUser() {
  try {
    return localStorage.getItem(LAST_USER_KEY) || '';
  } catch {
    return '';
  }
}

function rememberUser(username) {
  try {
    localStorage.setItem(LAST_USER_KEY, username);
  } catch {
    // Ignore storage access errors.
  }
}

function replaceUrl({ user, demo }) {
  try {
    const url = new URL(window.location.href);
    if (demo) {
      url.searchParams.set('demo', '1');
      url.searchParams.delete('user');
    } else {
      url.searchParams.delete('demo');
      if (user) url.searchParams.set('user', user);
      else url.searchParams.delete('user');
    }
    window.history.replaceState(null, '', url);
  } catch {
    // history.replaceState can be unavailable for local files.
  }
}

function ErrorTitle({ code }) {
  if (code === 'auth' || code === 'no-token') return 'BoardGameGeek needs a token';
  if (code === 'invalid-user' || code === 'no-user') return "That username didn't work";
  if (code === 'network') return "Couldn't reach BoardGameGeek";
  if (code === 'queued-timeout') return 'BGG is still preparing this one';
  if (code === 'rate-limit') return 'BGG is rate limiting requests';
  return 'Could not load that collection';
}

const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  p: 0,
  m: '-1px',
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

function AppShell({ mode, onToggleMode }) {
  const theme = useTheme();
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const bootedRef = useRef(false);

  const [boot] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      userParam: normalizeUsername(params.get('user') || ''),
      demo: params.get('demo') === '1',
      lastUser: normalizeUsername(getLastUser()),
    };
  });

  const [token, setToken] = useState(getStoredToken);
  const [tokenDialogOpen, setTokenDialogOpen] = useState(false);
  const [tokenRejected, setTokenRejected] = useState(false);
  const [pendingUsername, setPendingUsername] = useState('');
  const [usernameInput, setUsernameInput] = useState(boot.userParam || boot.lastUser);
  const [username, setUsername] = useState('');
  const [items, setItems] = useState([]);
  const [source, setSource] = useState(null);
  const [loadedAt, setLoadedAt] = useState(null);
  const [loading, setLoading] = useState(false);
  const [queue, setQueue] = useState(null);
  const [error, setError] = useState(null);
  const [selectedItem, setSelectedItem] = useState(null);
  const [snack, setSnack] = useState('');
  const [, refreshRelativeTime] = useState(0);

  useEffect(() => {
    if (!loadedAt) return undefined;
    const timer = window.setInterval(
      () => refreshRelativeTime((value) => value + 1),
      60000
    );
    return () => window.clearInterval(timer);
  }, [loadedAt]);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const loadDemo = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setUsername('');
    setUsernameInput('');
    setItems(DEMO_ITEMS);
    setSource('demo');
    setLoadedAt(Date.now());
    setLoading(false);
    setQueue(null);
    setError(null);
    setSelectedItem(null);
    setTokenRejected(false);
    replaceUrl({ demo: true });
    document.title = 'Demo shelf — BGG Shelf';
  }, []);

  const runLoad = useCallback(
    async (rawName, options = {}) => {
      const name = normalizeUsername(rawName);
      if (!name) {
        setError({
          code: 'no-user',
          message: 'Enter a BoardGameGeek username above to load a collection.',
        });
        inputRef.current?.focus();
        return;
      }

      const authToken = options.tokenOverride || token;
      if (!authToken) {
        setPendingUsername(name);
        setTokenDialogOpen(true);
        return;
      }

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      const switchingUser =
        normalizeUsername(username).toLowerCase() !== name.toLowerCase();

      setUsername(name);
      setUsernameInput(name);
      setSelectedItem(null);
      setError(null);
      setQueue(null);

      if (switchingUser) {
        setItems([]);
        setSource(null);
        setLoadedAt(null);
      }

      if (!options.force) {
        const cached = readCache(name);
        if (cached) {
          setItems(cached.items);
          setSource('cache');
          setLoadedAt(cached.savedAt);
          setLoading(false);
          setQueue(null);
          setTokenRejected(false);
          rememberUser(name);
          replaceUrl({ user: name });
          document.title = `${name}'s collection — BGG Shelf`;
          return;
        }
      }

      setLoading(true);

      try {
        const xml = await fetchCollectionXml(name, authToken, {
          signal: controller.signal,
          onStatus: (next) => {
            if (!controller.signal.aborted) setQueue(next);
          },
        });
        if (controller.signal.aborted) return;

        const parsed = parseCollectionXml(xml).map(enrichItem);
        writeCache(name, parsed);

        setItems(parsed);
        setSource('live');
        setLoadedAt(Date.now());
        setLoading(false);
        setQueue(null);
        setError(null);
        setTokenRejected(false);
        rememberUser(name);
        replaceUrl({ user: name });
        document.title = `${name}'s collection — BGG Shelf`;
      } catch (requestError) {
        if (controller.signal.aborted || requestError?.name === 'AbortError') return;
        const code =
          requestError instanceof BggError ? requestError.code : 'unknown';
        if (code === 'auth') {
          setTokenRejected(true);
          setPendingUsername(name);
          inputRef.current?.focus();
        }
        setLoading(false);
        setQueue(null);
        setError({
          code,
          message:
            requestError?.message || 'Something went wrong while loading that shelf.',
        });
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [token, username]
  );

  useEffect(() => {
    if (bootedRef.current) return;
    bootedRef.current = true;
    if (boot.demo) {
      loadDemo();
    } else if (boot.userParam && token) {
      runLoad(boot.userParam);
    }
  }, [boot, loadDemo, runLoad, token]);

  const openTokenDialog = useCallback(
    (retryName = '') => {
      setPendingUsername(normalizeUsername(retryName));
      setTokenDialogOpen(true);
    },
    []
  );

  const handleSaveToken = (nextToken) => {
    setToken(nextToken);
    try {
      localStorage.setItem(TOKEN_KEY, nextToken);
    } catch {
      // The app still works for this session.
    }
    setTokenDialogOpen(false);
    setTokenRejected(false);
    setSnack('API token saved');
    const retryName = pendingUsername;
    setPendingUsername('');
    if (retryName) runLoad(retryName, { tokenOverride: nextToken });
  };

  const handleRemoveToken = () => {
    setToken('');
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage access errors.
    }
    setTokenDialogOpen(false);
    setTokenRejected(false);
    setSnack('API token removed');
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    runLoad(usernameInput);
  };

  const handleRefresh = () => {
    if (source === 'demo') {
      loadDemo();
      return;
    }
    if (username) runLoad(username, { force: true });
  };

  const handleCopyLink = async () => {
    const url = new URL(window.location.href);
    url.hash = '';
    if (source === 'demo') {
      url.searchParams.set('demo', '1');
      url.searchParams.delete('user');
    } else if (username) {
      url.searchParams.set('user', username);
      url.searchParams.delete('demo');
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      setSnack('Link copied to clipboard');
    } catch {
      window.prompt('Copy this link:', url.toString());
    }
  };

  const errorAction = useMemo(() => {
    if (!error) return null;
    if (error.code === 'auth' || error.code === 'no-token') {
      return { label: 'Add API token', run: () => openTokenDialog(username) };
    }
    if (error.code === 'invalid-user' || error.code === 'no-user') {
      return {
        label: 'Change username',
        run: () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          window.setTimeout(() => inputRef.current?.focus(), 350);
        },
      };
    }
    return {
      label: 'Try again',
      run: () => {
        if (username) runLoad(username, { force: true });
      },
    };
  }, [error, openTokenDialog, runLoad, username]);

  const meta = useMemo(() => {
    if (source === 'demo') {
      return 'A sample shelf with made-up ratings and plays — no BGG account needed.';
    }
    if (!source || !username) {
      return 'Load any public collection to turn it into a sortable table.';
    }
    const count = items.length.toLocaleString('en-US');
    const age = loadedAt ? formatRelativeTime(loadedAt) : '';
    if (source === 'cache') {
      return `${count} items · saved copy from ${age}`;
    }
    return `${count} items · updated ${age}`;
  }, [items.length, loadedAt, source, username]);

  const showQueueAlert = queue && loading;

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 30,
          borderBottom: 1,
          borderColor: 'divider',
          backgroundColor: (currentTheme) =>
            alpha(currentTheme.palette.background.default, 0.78),
          backdropFilter: 'blur(14px)',
        }}
      >
        <Container
          maxWidth="xl"
          sx={{
            py: 1.4,
            display: 'flex',
            alignItems: 'center',
            gap: { xs: 1, sm: 2 },
          }}
        >
          <Box
            component="a"
            href="./"
            aria-label="BGG Shelf home"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <MeepleLogo size={34} />
            <Box>
              <Typography
                sx={{
                  fontFamily: theme.typography.h2.fontFamily,
                  fontWeight: 700,
                  fontSize: 18,
                  lineHeight: 1,
                  letterSpacing: '-0.02em',
                }}
              >
                BGG{' '}
                <Box component="span" sx={{ color: 'primary.main', fontStyle: 'italic' }}>
                  Shelf
                </Box>
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: { xs: 'none', sm: 'block' }, mt: 0.25 }}
              >
                Any collection, one table
              </Typography>
            </Box>
          </Box>

          <Box sx={{ flex: 1 }} />

          <Button
            onClick={() => openTokenDialog()}
            color="inherit"
            size="small"
            startIcon={<KeyRounded fontSize="small" />}
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              color: 'text.secondary',
            }}
          >
            {token ? 'API token' : 'Add API token'}
            <Box
              component="span"
              sx={{
                ml: 1,
                width: 7,
                height: 7,
                borderRadius: '50%',
                bgcolor: token
                  ? tokenRejected
                    ? 'error.main'
                    : 'success.main'
                  : 'warning.main',
              }}
            />
          </Button>

          <Tooltip
            title={
              token
                ? tokenRejected
                  ? 'Token rejected — open settings'
                  : 'API token saved'
                : 'Add a BoardGameGeek API token'
            }
          >
            <IconButton
              onClick={() => openTokenDialog()}
              aria-label="API token settings"
              sx={{
                display: { xs: 'inline-flex', sm: 'none' },
                color: token
                  ? tokenRejected
                    ? 'error.main'
                    : 'success.main'
                  : 'warning.main',
              }}
            >
              <KeyRounded />
            </IconButton>
          </Tooltip>

          <Tooltip title={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}>
            <IconButton
              onClick={onToggleMode}
              aria-label={`Switch to ${mode === 'dark' ? 'light' : 'dark'} mode`}
            >
              {mode === 'dark' ? <LightModeRounded /> : <DarkModeRounded />}
            </IconButton>
          </Tooltip>
        </Container>
      </Box>

      <Box sx={{ flex: 1 }}>
        <Container maxWidth="xl" sx={{ position: 'relative' }}>
          <Box
            component="section"
            sx={{
              position: 'relative',
              pt: { xs: 6, md: 9 },
              pb: { xs: 4, md: 6 },
            }}
          >
            <Box
              sx={{
                position: 'absolute',
                right: { lg: 80 },
                top: { lg: 70 },
                display: { xs: 'none', lg: 'block' },
                color: 'primary.main',
                opacity: 0.07,
                transform: 'rotate(-9deg)',
                pointerEvents: 'none',
              }}
            >
              <MeepleMark size={250} />
            </Box>

            <Box sx={{ maxWidth: 800, position: 'relative' }}>
              <Typography variant="overline" color="primary.main">
                BoardGameGeek collection viewer
              </Typography>
              <Typography variant="h1" component="h1" sx={{ mt: 1.5 }}>
                Any shelf,
                <br />
                <Box
                  component="span"
                  sx={{ fontStyle: 'italic', color: 'primary.main' }}
                >
                  one tidy table.
                </Box>
              </Typography>
              <Typography
                variant="body1"
                color="text.secondary"
                sx={{ mt: 2.5, maxWidth: 640, fontSize: { xs: '1rem', md: '1.08rem' } }}
              >
                Type in a BoardGameGeek username to pull their public collection
                into a fast, sortable table. Ratings, weights, play times, logged
                plays, and the wishlist — all in one place.
              </Typography>

              <Box
                component="form"
                onSubmit={handleSubmit}
                sx={{
                  mt: 4,
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1.25,
                  maxWidth: 660,
                }}
              >
                <TextField
                  inputRef={inputRef}
                  value={usernameInput}
                  onChange={(event) => setUsernameInput(event.target.value)}
                  placeholder="BGG username"
                  autoComplete="off"
                  spellCheck={false}
                  sx={{
                    flex: '1 1 270px',
                    '& .MuiOutlinedInput-root': {
                      height: 54,
                      borderRadius: 999,
                      backgroundColor: 'background.paper',
                      pl: 1,
                    },
                  }}
                  slotProps={{
                    htmlInput: { 'aria-label': 'BoardGameGeek username' },
                    input: {
                      startAdornment: (
                        <InputAdornment position="start">
                          <Typography color="text.disabled" sx={{ ml: 0.5 }}>
                            @
                          </Typography>
                        </InputAdornment>
                      ),
                    },
                  }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={loading}
                  startIcon={
                    loading ? (
                      <CircularProgress size={16} thickness={5} color="inherit" />
                    ) : (
                      <SearchRounded />
                    )
                  }
                  sx={{ height: 54, px: 3.5, minWidth: 172 }}
                >
                  {loading ? 'Loading…' : 'Load collection'}
                </Button>
              </Box>

              {!token ? (
                <Alert
                  severity="info"
                  icon={<KeyRounded fontSize="small" />}
                  sx={{
                    mt: 2.5,
                    maxWidth: 660,
                    borderRadius: 3,
                    alignItems: 'center',
                  }}
                  action={
                    <Button color="inherit" size="small" onClick={() => openTokenDialog()}>
                      Add token
                    </Button>
                  }
                >
                  BGG requires a free API token for collection data. Add yours once
                  and it stays in this browser.
                </Alert>
              ) : (
                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{ mt: 2, color: 'text.secondary', flexWrap: 'wrap', alignItems: 'center' }}
                >
                  <CheckCircleRounded
                    sx={{
                      fontSize: 16,
                      color: tokenRejected ? 'error.main' : 'success.main',
                    }}
                  />
                  <Typography variant="caption">
                    {tokenRejected
                      ? 'BGG rejected the saved token.'
                      : 'API token saved in this browser.'}
                  </Typography>
                  <Button
                    size="small"
                    color="inherit"
                    onClick={() => openTokenDialog(username)}
                    sx={{ minWidth: 0, fontSize: 12 }}
                  >
                    {tokenRejected ? 'Replace token' : 'Manage'}
                  </Button>
                </Stack>
              )}

              <Box sx={{ mt: 1.5 }}>
                <Button
                  size="small"
                  color="inherit"
                  onClick={loadDemo}
                  sx={{ color: 'text.secondary' }}
                >
                  Preview with demo data
                </Button>
              </Box>
            </Box>
          </Box>

          <Box
            component="section"
            id="collection"
            aria-labelledby="collection-title"
            aria-busy={loading}
            sx={{ pb: { xs: 6, md: 9 } }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{
                alignItems: { xs: 'flex-start', sm: 'flex-end' },
                justifyContent: 'space-between',
              }}
            >
              <Box>
                <Typography variant="overline" color="text.secondary">
                  The table
                </Typography>
                <Typography
                  id="collection-title"
                  variant="h2"
                  component="h2"
                  sx={{ mt: 0.4, wordBreak: 'break-word' }}
                >
                  {source === 'demo'
                    ? 'Demo shelf'
                    : username
                      ? `@${username}`
                      : 'Collection'}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>
                  {meta}
                </Typography>
              </Box>

              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'center', flexWrap: 'wrap' }}
              >
                {source === 'live' && (
                  <Chip
                    label="Live"
                    color="success"
                    size="small"
                    variant="outlined"
                  />
                )}
                {source === 'cache' && (
                  <Chip label="Saved copy" size="small" variant="outlined" />
                )}
                {source === 'demo' && (
                  <Chip
                    label="Demo data"
                    color="secondary"
                    size="small"
                    variant="outlined"
                  />
                )}
                {source && (
                  <Button
                    size="small"
                    color="inherit"
                    startIcon={<ContentCopyRounded fontSize="small" />}
                    onClick={handleCopyLink}
                  >
                    Copy link
                  </Button>
                )}
              </Stack>
            </Stack>

            {source === 'demo' && (
              <Alert
                severity="info"
                icon={<InfoOutlined fontSize="small" />}
                sx={{ mt: 2, borderRadius: 2.5 }}
                action={
                  <Button color="inherit" size="small" onClick={() => openTokenDialog()}>
                    Connect BGG
                  </Button>
                }
              >
                <strong>This is a sample shelf.</strong> The games are real; the
                ratings, plays, and statuses are made up so you can try the table.
              </Alert>
            )}

            {error && items.length > 0 && (
              <Alert
                severity="error"
                sx={{ mt: 2, borderRadius: 2.5 }}
                action={
                  errorAction && (
                    <Button color="inherit" size="small" onClick={errorAction.run}>
                      {errorAction.label}
                    </Button>
                  )
                }
              >
                <AlertTitle>{ErrorTitle({ code: error.code })}</AlertTitle>
                {error.message}
              </Alert>
            )}

            {showQueueAlert && (
              <Alert
                severity="info"
                icon={<CircularProgress size={17} thickness={5} />}
                sx={{ mt: 2, borderRadius: 2.5 }}
              >
                <AlertTitle sx={{ mb: 0.25 }}>
                  {queue.phase === 'queued'
                    ? 'BGG is preparing this collection…'
                    : queue.phase === 'rate-limited'
                      ? 'Waiting for BGG to lift its rate limit…'
                      : 'Contacting BoardGameGeek…'}
                </AlertTitle>
                {queue.phase === 'queued' ? (
                  <>
                    Collection requests are sometimes queued on BGG. Attempt{' '}
                    {queue.attempt} of {queue.maxAttempts}. This can take up to a
                    minute.
                  </>
                ) : queue.phase === 'rate-limited' ? (
                  <>BGG asked us to wait a few seconds before trying again.</>
                ) : (
                  <>Fetching the latest collection.</>
                )}
                <LinearProgress sx={{ mt: 1.25 }} />
              </Alert>
            )}

            {items.length > 0 ? (
              <>
                <Box sx={{ mt: 3 }}>
                  <StatStrip items={items} />
                </Box>
                <Box sx={{ mt: 2 }}>
                  <CollectionPanel
                    items={items}
                    loading={loading}
                    username={source === 'demo' ? 'demo' : username}
                    onRefresh={handleRefresh}
                    onOpenDetails={setSelectedItem}
                    onExported={() => setSnack('CSV downloaded')}
                  />
                </Box>
              </>
            ) : loading ? (
              <Paper
                variant="outlined"
                sx={{
                  mt: 3,
                  py: { xs: 8, md: 11 },
                  px: 3,
                  textAlign: 'center',
                  backgroundColor: (currentTheme) =>
                    alpha(currentTheme.palette.background.paper, 0.8),
                }}
              >
                <CircularProgress size={32} thickness={3} />
                <Typography variant="h5" component="p" sx={{ mt: 2.5 }}>
                  Pulling the shelf…
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1, maxWidth: 440, mx: 'auto' }}
                >
                  Fetching {username ? `@${username}` : 'the collection'} from
                  BoardGameGeek.
                </Typography>
              </Paper>
            ) : error ? (
              <Paper
                variant="outlined"
                sx={{
                  mt: 3,
                  py: { xs: 7, md: 9 },
                  px: 3,
                  textAlign: 'center',
                  backgroundColor: (currentTheme) =>
                    alpha(currentTheme.palette.background.paper, 0.8),
                }}
              >
                <ErrorOutlineRounded sx={{ fontSize: 42, color: 'error.main' }} />
                <Typography variant="h3" component="p" sx={{ mt: 1.5 }}>
                  {ErrorTitle({ code: error.code })}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1.25, maxWidth: 480, mx: 'auto' }}
                >
                  {error.message}
                </Typography>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.25}
                  sx={{ mt: 3, justifyContent: 'center' }}
                >
                  {errorAction && (
                    <Button variant="contained" onClick={errorAction.run}>
                      {errorAction.label}
                    </Button>
                  )}
                  <Button variant="outlined" onClick={loadDemo}>
                    Preview demo instead
                  </Button>
                </Stack>
              </Paper>
            ) : source ? (
              <Paper
                variant="outlined"
                sx={{
                  mt: 3,
                  py: { xs: 7, md: 9 },
                  px: 3,
                  textAlign: 'center',
                }}
              >
                <MeepleMark
                  size={46}
                  sx={{ color: 'text.disabled', opacity: 0.5 }}
                />
                <Typography variant="h3" component="p" sx={{ mt: 1.5 }}>
                  This shelf is empty
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1.25, maxWidth: 480, mx: 'auto' }}
                >
                  BGG returned 0 items for @{username}. The collection may be empty
                  or marked private.
                </Typography>
                <Button variant="outlined" onClick={handleRefresh} sx={{ mt: 3 }}>
                  Check again
                </Button>
              </Paper>
            ) : (
              <Paper
                variant="outlined"
                sx={{
                  mt: 3,
                  py: { xs: 7, md: 10 },
                  px: 3,
                  textAlign: 'center',
                  position: 'relative',
                  overflow: 'hidden',
                  backgroundColor: (currentTheme) =>
                    alpha(currentTheme.palette.background.paper, 0.8),
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    width: 280,
                    height: 280,
                    borderRadius: '50%',
                    top: -170,
                    right: -80,
                    backgroundColor: 'primary.main',
                    opacity: 0.05,
                  },
                }}
              >
                <Box
                  sx={{
                    width: 76,
                    height: 76,
                    borderRadius: 3,
                    display: 'grid',
                    placeItems: 'center',
                    bgcolor: 'action.hover',
                    color: 'primary.main',
                    mx: 'auto',
                    mb: 2.5,
                  }}
                >
                  <MeepleMark size={42} />
                </Box>
                <Typography variant="h3" component="p">
                  Nothing on the table yet
                </Typography>
                <Typography
                  variant="body1"
                  color="text.secondary"
                  sx={{ mt: 1.25, maxWidth: 520, mx: 'auto' }}
                >
                  Enter a BGG username above to turn a public collection into a
                  sortable, searchable shelf.
                </Typography>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  sx={{ mt: 3, justifyContent: 'center' }}
                >
                  {!token && (
                    <Button
                      variant="contained"
                      startIcon={<KeyRounded />}
                      onClick={() => openTokenDialog()}
                    >
                      Add your API token
                    </Button>
                  )}
                  <Button
                    variant={token ? 'contained' : 'outlined'}
                    onClick={loadDemo}
                  >
                    Preview the demo shelf
                  </Button>
                </Stack>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', mt: 2.5 }}
                >
                  {token
                    ? 'Your token is saved. Load any public collection above.'
                    : 'A free BoardGameGeek application token is required for live collections.'}
                </Typography>
              </Paper>
            )}

            <Box aria-live="polite" aria-atomic="true" sx={visuallyHidden}>
              {loading
                ? 'Loading collection from BoardGameGeek'
                : error
                  ? `${ErrorTitle({ code: error.code })}. ${error.message}`
                  : items.length > 0
                    ? `Loaded ${items.length} items`
                    : ''}
            </Box>
          </Box>
        </Container>
      </Box>

      <Box
        component="footer"
        sx={{
          borderTop: 1,
          borderColor: 'divider',
          backgroundColor: (currentTheme) =>
            alpha(currentTheme.palette.background.paper, 0.55),
          py: 3,
          mt: 4,
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
            }}
          >
            <Typography variant="caption" color="text.secondary">
              Built with React, MUI X Data Grid, and the{' '}
              <Link
                href="https://boardgamegeek.com/wiki/page/BGG_XML_API2"
                target="_blank"
                rel="noopener noreferrer"
                color="inherit"
                underline="hover"
              >
                BGG XML API
              </Link>
              . Not affiliated with BoardGameGeek.
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Your token stays in this browser and is sent only to boardgamegeek.com.
            </Typography>
          </Stack>
        </Container>
      </Box>

      <TokenDialog
        open={tokenDialogOpen}
        token={token}
        tokenRejected={tokenRejected}
        onClose={() => {
          setTokenDialogOpen(false);
          setPendingUsername('');
        }}
        onSave={handleSaveToken}
        onRemove={handleRemoveToken}
      />

      <DetailsDrawer
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
      />

      <Snackbar
        open={Boolean(snack)}
        autoHideDuration={4000}
        onClose={() => setSnack('')}
        message={snack}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  );
}

export default function App() {
  const [mode, setMode] = useState(getStoredMode);
  const theme = useMemo(() => buildTheme(mode), [mode]);

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const toggleMode = () => {
    setMode((current) => {
      const next = current === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(MODE_KEY, next);
      } catch {
        // Ignore storage access errors.
      }
      return next;
    });
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppShell mode={mode} onToggleMode={toggleMode} />
    </ThemeProvider>
  );
}
