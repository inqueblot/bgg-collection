import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Link,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import KeyRounded from '@mui/icons-material/KeyRounded';
import VisibilityOffRounded from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRounded from '@mui/icons-material/VisibilityRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';

function cleanToken(value) {
  return value.trim().replace(/^Bearer\s+/i, '');
}

export default function TokenDialog({
  open,
  token,
  tokenRejected = false,
  onClose,
  onSave,
  onRemove,
}) {
  const [value, setValue] = useState(token);
  const [visible, setVisible] = useState(false);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setValue(token);
    setVisible(false);
    setTouched(false);
  }, [open, token]);

  const cleaned = cleanToken(value);
  const showError = touched && !cleaned;

  const handleSave = () => {
    setTouched(true);
    if (!cleaned) return;
    onSave(cleaned);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="token-dialog-title"
      slotProps={{
        paper: {
          sx: {
            p: { xs: 1, sm: 1.5 },
            backgroundImage: (theme) =>
              theme.palette.mode === 'dark'
                ? 'radial-gradient(circle at 100% 0%, rgba(143,208,173,0.09), transparent 45%)'
                : 'radial-gradient(circle at 100% 0%, rgba(35,97,77,0.08), transparent 45%)',
          },
        },
      }}
    >
      <DialogTitle sx={{ position: 'relative', pr: 6, pt: 2 }}>
        <Stack direction="row" spacing={1.75} sx={{ alignItems: 'flex-start' }}>
          <Box
            sx={{
              width: 42,
              height: 42,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'action.hover',
              color: 'primary.main',
              flexShrink: 0,
            }}
          >
            <KeyRounded />
          </Box>
          <Box>
            <Typography id="token-dialog-title" variant="h5" component="h2">
              Connect to BoardGameGeek
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
              BGG now requires a free API token for collection data.
            </Typography>
          </Box>
        </Stack>
        <IconButton
          onClick={onClose}
          aria-label="Close token settings"
          sx={{ position: 'absolute', top: 14, right: 14 }}
        >
          <CloseRounded />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        {tokenRejected && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            BGG rejected the token that was saved. Create a fresh token and paste it
            below.
          </Alert>
        )}

        <Alert severity="info" icon={<KeyRounded fontSize="small" />} sx={{ mb: 2.5 }}>
          Since 2026 the XML API returns <strong>401 Unauthorized</strong> without a
          registered application token. This is a BGG account setting, not a password.
        </Alert>

        <Typography variant="subtitle2" sx={{ mb: 1 }}>
          How to get one
        </Typography>
        <Box
          component="ol"
          sx={{
            m: 0,
            mb: 2.5,
            pl: 2.5,
            typography: 'body2',
            color: 'text.secondary',
            '& li': { mb: 0.7, pl: 0.5 },
            '& li::marker': { color: 'primary.main', fontWeight: 700 },
          }}
        >
          <li>
            Sign in to your account on{' '}
            <Link
              href="https://boardgamegeek.com"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
            >
              BoardGameGeek
            </Link>
            .
          </li>
          <li>
            Open the{' '}
            <Link
              href="https://boardgamegeek.com/applications"
              target="_blank"
              rel="noopener noreferrer"
              underline="hover"
            >
              API applications page
            </Link>{' '}
            and register an application. Personal use is fine.
          </li>
          <li>Create a token for that application and paste it below.</li>
        </Box>

        <TextField
          autoFocus
          fullWidth
          label="API token"
          placeholder="Paste your BGG application token"
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          onBlur={() => setTouched(true)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              handleSave();
            }
          }}
          error={showError}
          helperText={showError ? 'A token is required to load a collection.' : ' '}
          slotProps={{
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    onClick={() => setVisible((current) => !current)}
                    aria-label={visible ? 'Hide token' : 'Show token'}
                    edge="end"
                    size="small"
                  >
                    {visible ? (
                      <VisibilityOffRounded fontSize="small" />
                    ) : (
                      <VisibilityRounded fontSize="small" />
                    )}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: -0.5 }}>
          Stored only in this browser&apos;s local storage and sent only to
          boardgamegeek.com. This page has no backend.
        </Typography>
      </DialogContent>

      <DialogActions sx={{ px: { xs: 2, sm: 3 }, pb: 2.5, pt: 1 }}>
        {token && (
          <Button color="error" onClick={onRemove}>
            Remove token
          </Button>
        )}
        <Box sx={{ flex: 1 }} />
        <Button onClick={onClose} color="inherit">
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={!cleaned}>
          Save token
        </Button>
        <IconButton
          component="a"
          href="https://boardgamegeek.com/applications"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open the BGG applications page"
          sx={{ ml: 0.5 }}
          size="small"
        >
          <OpenInNewRounded fontSize="small" />
        </IconButton>
      </DialogActions>
    </Dialog>
  );
}
