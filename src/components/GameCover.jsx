import { useState } from 'react';
import { Box } from '@mui/material';
import { getCoverHue, getInitials } from '../game.js';
import { serifFont } from '../theme.js';

export function GameCover({ item, size = 44, sx }) {
  const [failed, setFailed] = useState(false);
  const source = item.thumbnail || item.image;
  const hue = getCoverHue(item.name);
  const base = {
    width: size,
    height: size,
    flexShrink: 0,
    borderRadius: 1.5,
    ...sx,
  };

  if (!source || failed) {
    return (
      <Box
        sx={{
          ...base,
          display: 'grid',
          placeItems: 'center',
          background: `linear-gradient(145deg, hsl(${hue} 34% 27%), hsl(${
            (hue + 55) % 360
          } 40% 17%))`,
          color: 'rgba(255,255,255,0.93)',
          fontFamily: serifFont,
          fontWeight: 600,
          fontSize: size * 0.33,
          letterSpacing: '-0.03em',
          boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.13)',
        }}
      >
        {getInitials(item.name)}
      </Box>
    );
  }

  return (
    <Box
      component="img"
      src={source}
      alt=""
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      sx={{
        ...base,
        objectFit: 'cover',
        bgcolor: 'action.hover',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      }}
    />
  );
}

export function CoverBanner({ item }) {
  const [failed, setFailed] = useState(false);
  const source = item.image || item.thumbnail;
  const hue = getCoverHue(item.name);

  return (
    <Box
      sx={{
        position: 'relative',
        height: { xs: 190, sm: 230 },
        flexShrink: 0,
        overflow: 'hidden',
        background: `linear-gradient(150deg, hsl(${hue} 34% 27%), hsl(${
          (hue + 55) % 360
        } 42% 15%))`,
      }}
    >
      {source && !failed ? (
        <>
          <Box
            component="img"
            src={source}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(to top, rgba(8,14,11,0.72), rgba(8,14,11,0) 62%)',
            }}
          />
        </>
      ) : (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: 'rgba(255,255,255,0.9)',
            fontFamily: serifFont,
            fontSize: '3.4rem',
            fontWeight: 600,
            letterSpacing: '-0.04em',
          }}
        >
          {getInitials(item.name)}
        </Box>
      )}
    </Box>
  );
}
