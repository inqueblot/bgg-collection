import { alpha, createTheme } from '@mui/material/styles';

export const serifFont =
  '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif';

export const sansFont =
  'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export function buildTheme(mode) {
  const dark = mode === 'dark';
  const primary = dark
    ? { main: '#8fd0ad', light: '#b8e5cb', dark: '#63a983', contrastText: '#0b1410' }
    : { main: '#23614d', light: '#43826b', dark: '#173f32', contrastText: '#fffdf7' };
  const secondary = dark
    ? { main: '#e3a864', light: '#efc38e', dark: '#b87c3a', contrastText: '#1b1208' }
    : { main: '#a8641f', light: '#c8823a', dark: '#7d4812', contrastText: '#fffdf7' };
  const background = dark
    ? { default: '#0f1512', paper: '#171f1a' }
    : { default: '#f4f0e5', paper: '#fdfaf3' };
  const text = dark
    ? { primary: '#edf2ea', secondary: '#a3b0a6' }
    : { primary: '#1d2923', secondary: '#5b685f' };
  const divider = dark ? 'rgba(237, 242, 234, 0.12)' : 'rgba(29, 41, 35, 0.13)';
  const dotColor = dark ? 'rgba(237, 242, 234, 0.045)' : 'rgba(29, 41, 35, 0.045)';

  return createTheme({
    palette: {
      mode,
      primary,
      secondary,
      background,
      text,
      divider,
      success: { main: dark ? '#7ec9a2' : '#2f7d5b' },
      warning: { main: dark ? '#e5ac66' : '#a45c12' },
      info: { main: dark ? '#7ec1dc' : '#2e6f8e' },
      error: { main: dark ? '#ef8a84' : '#a33d38' },
    },
    shape: { borderRadius: 12 },
    typography: {
      fontFamily: sansFont,
      h1: {
        fontFamily: serifFont,
        fontWeight: 600,
        fontSize: 'clamp(2.65rem, 5.2vw, 4.5rem)',
        lineHeight: 0.99,
        letterSpacing: '-0.038em',
      },
      h2: {
        fontFamily: serifFont,
        fontWeight: 600,
        fontSize: 'clamp(1.9rem, 3.2vw, 2.75rem)',
        lineHeight: 1.08,
        letterSpacing: '-0.025em',
      },
      h3: {
        fontFamily: serifFont,
        fontWeight: 600,
        fontSize: 'clamp(1.5rem, 2.4vw, 2rem)',
        letterSpacing: '-0.02em',
      },
      h4: {
        fontFamily: serifFont,
        fontWeight: 600,
        fontSize: '1.55rem',
        lineHeight: 1.2,
        letterSpacing: '-0.015em',
      },
      h5: {
        fontFamily: serifFont,
        fontWeight: 600,
        fontSize: '1.2rem',
        letterSpacing: '-0.01em',
      },
      h6: { fontWeight: 700, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 700, letterSpacing: '0.01em' },
      overline: {
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.16em',
        lineHeight: 1.8,
      },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
      body2: { lineHeight: 1.65 },
      caption: { lineHeight: 1.5 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: { backgroundColor: background.default },
          body: {
            backgroundColor: background.default,
            backgroundImage: [
              `radial-gradient(circle at 10% -8%, ${alpha(primary.main, dark ? 0.14 : 0.11)}, transparent 42%)`,
              `radial-gradient(circle at 94% 2%, ${alpha(secondary.main, dark ? 0.12 : 0.1)}, transparent 38%)`,
              `radial-gradient(${dotColor} 1px, transparent 1px)`,
            ].join(', '),
            backgroundSize: 'auto, auto, 24px 24px',
            backgroundAttachment: 'fixed, fixed, fixed',
            backgroundRepeat: 'no-repeat, no-repeat, repeat',
          },
          '::selection': {
            backgroundColor: alpha(primary.main, 0.25),
          },
          '*': { scrollbarWidth: 'thin', scrollbarColor: `${alpha(text.secondary, 0.4)} transparent` },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: 999,
            paddingInline: 20,
            paddingBlock: 8,
            fontWeight: 600,
          },
          sizeLarge: { paddingInline: 26, paddingBlock: 12, fontSize: 15 },
          containedPrimary: { '&:hover': { backgroundColor: primary.dark } },
        },
      },
      MuiIconButton: {
        styleOverrides: {
          root: { borderRadius: 10 },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          outlined: { borderColor: divider },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 24, backgroundImage: 'none' },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: { backgroundImage: 'none', border: 0 },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 999, fontWeight: 600 },
        },
      },
      MuiTooltip: {
        defaultProps: { arrow: true },
        styleOverrides: {
          tooltip: {
            fontSize: 12,
            lineHeight: 1.5,
            padding: '7px 11px',
            borderRadius: 8,
            backgroundColor: dark ? '#e8eee6' : '#22302a',
            color: dark ? '#14201a' : '#fdfaf3',
          },
          arrow: { color: dark ? '#e8eee6' : '#22302a' },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: { height: 3, borderRadius: 999 },
        },
      },
      MuiDataGrid: {
        styleOverrides: {
          root: {
            border: 0,
            backgroundColor: 'transparent',
            '--DataGrid-rowBorderColor': divider,
            '--DataGrid-containerBackground': 'transparent',
            '& .MuiDataGrid-withBorderColor': { borderColor: divider },
          },
          columnHeaders: {
            backgroundColor: alpha(primary.main, dark ? 0.07 : 0.045),
          },
          columnHeader: {
            paddingInline: 12,
            color: text.secondary,
            '&:hover, &:focus-within': { color: text.primary },
          },
          columnHeaderTitle: {
            fontWeight: 700,
            fontSize: 10.5,
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
          },
          cell: {
            borderColor: divider,
            paddingInline: 12,
            fontSize: 13.5,
            fontVariantNumeric: 'tabular-nums',
            '&:focus, &:focus-within': { outline: 'none' },
          },
          row: {
            cursor: 'pointer',
            '&:hover': {
              backgroundColor: alpha(primary.main, dark ? 0.08 : 0.055),
            },
            '&.Mui-selected': {
              backgroundColor: alpha(primary.main, dark ? 0.12 : 0.08),
            },
          },
          footerContainer: {
            borderTop: `1px solid ${divider}`,
            color: text.secondary,
            fontSize: 13,
          },
          menu: {
            '& .MuiPaper-root': {
              border: `1px solid ${divider}`,
              boxShadow: dark
                ? '0 18px 40px rgba(0,0,0,0.5)'
                : '0 18px 40px rgba(29,41,35,0.14)',
            },
          },
        },
      },
    },
  });
}
