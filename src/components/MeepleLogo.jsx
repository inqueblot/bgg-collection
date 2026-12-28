import { Box } from '@mui/material';

export function MeepleMark({ size = 24, ...props }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="5" r="3" fill="currentColor" />
      <path
        fill="currentColor"
        d="M8.6 8.8 4.8 10.4A2 2 0 0 0 3.6 12.3v2.2a1.8 1.8 0 0 0 3.6 0v-1.6l2.4-1-1.4 7.3A1.9 1.9 0 0 0 10.1 21h3.8a1.9 1.9 0 0 0 1.9-1.8l-1.4-7.3 2.4 1v1.6a1.8 1.8 0 0 0 3.6 0v-2.2a2 2 0 0 0-1.2-1.9l-3.8-1.6Z"
      />
    </Box>
  );
}

export default function MeepleLogo({ size = 36 }) {
  return (
    <Box
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: `${Math.max(8, size * 0.26)}px`,
        display: 'grid',
        placeItems: 'center',
        bgcolor: 'primary.main',
        color: 'primary.contrastText',
        boxShadow: (theme) =>
          theme.palette.mode === 'dark'
            ? '0 6px 18px rgba(0,0,0,0.35)'
            : '0 6px 16px rgba(35,97,77,0.22)',
      }}
    >
      <MeepleMark size={size * 0.64} />
    </Box>
  );
}
