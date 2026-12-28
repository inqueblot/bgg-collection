import { Box, Paper, Typography } from '@mui/material';
import GridViewRounded from '@mui/icons-material/GridViewRounded';
import ExtensionRounded from '@mui/icons-material/ExtensionRounded';
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded';
import BookmarkRounded from '@mui/icons-material/BookmarkRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import StarRounded from '@mui/icons-material/StarRounded';

export function computeStats(items) {
  const rated = items.filter(
    (item) => item.myRating != null && !Number.isNaN(Number(item.myRating))
  );
  const averageRating =
    rated.length > 0
      ? rated.reduce((sum, item) => sum + Number(item.myRating), 0) / rated.length
      : null;

  return {
    games: items.filter((item) => !item.isExpansion).length,
    expansions: items.filter((item) => item.isExpansion).length,
    owned: items.filter((item) => item.status.own).length,
    wishlist: items.filter((item) => item.status.wishlist || item.status.wanttobuy)
      .length,
    plays: items.reduce((sum, item) => sum + (Number(item.plays) || 0), 0),
    averageRating,
    ratedCount: rated.length,
  };
}

function StatCard({ icon: Icon, label, value, detail, accent = 'primary' }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        minHeight: 108,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: (theme) =>
          theme.palette.mode === 'dark'
            ? 'rgba(23, 31, 26, 0.72)'
            : 'rgba(253, 250, 243, 0.78)',
        backdropFilter: 'blur(6px)',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 'auto -24px -38px auto',
          width: 90,
          height: 90,
          borderRadius: '50%',
          backgroundColor: (theme) => theme.palette[accent].main,
          opacity: 0.07,
        },
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.3 }}>
          {label}
        </Typography>
        <Icon sx={{ fontSize: 18, color: `${accent}.main`, opacity: 0.8 }} />
      </Box>
      <Box sx={{ mt: 1 }}>
        <Typography
          sx={{
            fontFamily: (theme) => theme.typography.h2.fontFamily,
            fontSize: '1.7rem',
            fontWeight: 600,
            lineHeight: 1,
            letterSpacing: '-0.03em',
          }}
        >
          {value}
        </Typography>
        {detail && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', mt: 0.5 }}
          >
            {detail}
          </Typography>
        )}
      </Box>
    </Paper>
  );
}

export default function StatStrip({ items }) {
  const stats = computeStats(items);

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          sm: 'repeat(3, minmax(0, 1fr))',
          lg: 'repeat(6, minmax(0, 1fr))',
        },
        gap: 1.5,
      }}
    >
      <StatCard
        icon={GridViewRounded}
        label="Games"
        value={stats.games.toLocaleString('en-US')}
        detail="base games"
      />
      <StatCard
        icon={ExtensionRounded}
        label="Expansions"
        value={stats.expansions.toLocaleString('en-US')}
        detail="on the shelf"
        accent="secondary"
      />
      <StatCard
        icon={CheckCircleRounded}
        label="Owned"
        value={stats.owned.toLocaleString('en-US')}
        detail="items marked owned"
      />
      <StatCard
        icon={BookmarkRounded}
        label="Wishlist"
        value={stats.wishlist.toLocaleString('en-US')}
        detail="wanted or to buy"
        accent="secondary"
      />
      <StatCard
        icon={PlayArrowRounded}
        label="Plays"
        value={stats.plays.toLocaleString('en-US')}
        detail="logged plays"
      />
      <StatCard
        icon={StarRounded}
        label="My rating"
        value={stats.averageRating ? stats.averageRating.toFixed(1) : '—'}
        detail={
          stats.ratedCount > 0
            ? `average of ${stats.ratedCount} rated`
            : 'nothing rated yet'
        }
        accent="secondary"
      />
    </Box>
  );
}
