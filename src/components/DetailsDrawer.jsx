import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import StarRounded from '@mui/icons-material/StarRounded';
import PeopleAltRounded from '@mui/icons-material/PeopleAltRounded';
import AccessTimeRounded from '@mui/icons-material/AccessTimeRounded';
import EmojiEventsRounded from '@mui/icons-material/EmojiEventsRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import { CoverBanner } from './GameCover.jsx';
import { StatusLegend } from './StatusBadges.jsx';
import {
  formatAverage,
  formatMyRating,
  formatRank,
  formatWeight,
} from '../game.js';

function DetailStat({ icon: Icon, label, value, detail }) {
  return (
    <Box
      sx={{
        p: 1.5,
        borderRadius: 2,
        backgroundColor: (theme) =>
          theme.palette.mode === 'dark'
            ? 'rgba(255,255,255,0.035)'
            : 'rgba(29,41,35,0.035)',
        border: 1,
        borderColor: 'divider',
      }}
    >
      <Stack direction="row" spacing={0.75} sx={{ mb: 0.5, alignItems: 'center' }}>
        <Icon sx={{ fontSize: 15, color: 'text.secondary' }} />
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
      </Stack>
      <Typography sx={{ fontWeight: 700, fontSize: 14.5, lineHeight: 1.25 }}>
        {value}
      </Typography>
      {detail && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
          {detail}
        </Typography>
      )}
    </Box>
  );
}

export default function DetailsDrawer({ item, onClose }) {
  const [lastItem, setLastItem] = useState(null);

  useEffect(() => {
    if (item) setLastItem(item);
  }, [item]);

  const game = item ?? lastItem;

  return (
    <Drawer
      anchor="right"
      open={Boolean(item)}
      onClose={onClose}
      aria-label={game ? `${game.name} details` : 'Game details'}
      slotProps={{
        paper: {
          sx: {
            width: { xs: '100%', sm: 450 },
            backgroundColor: 'background.paper',
          },
        },
      }}
    >
      {game && (
        <>
          <Box sx={{ position: 'relative', flexShrink: 0 }}>
            <CoverBanner item={game} />
            <IconButton
              onClick={onClose}
              aria-label="Close details"
              sx={{
                position: 'absolute',
                top: 14,
                right: 14,
                color: '#fff',
                bgcolor: 'rgba(10,16,12,0.45)',
                backdropFilter: 'blur(8px)',
                '&:hover': { bgcolor: 'rgba(10,16,12,0.65)' },
              }}
            >
              <CloseRounded />
            </IconButton>
            <Box
              sx={{
                position: 'absolute',
                left: 24,
                right: 24,
                bottom: 18,
                color: '#fff',
              }}
            >
              <Typography
                variant="overline"
                sx={{ color: 'rgba(255,255,255,0.72)', display: 'block' }}
              >
                {game.isExpansion ? 'Expansion' : 'Base game'}
                {game.year ? ` · ${game.year}` : ''}
              </Typography>
              <Typography
                variant="h4"
                component="h2"
                sx={{ textShadow: '0 2px 20px rgba(0,0,0,0.35)' }}
              >
                {game.name}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ p: 3, pb: 4 }}>
            {game.statusLabels.length > 0 && (
              <Box sx={{ mb: 2.5 }}>
                <StatusLegend item={game} />
              </Box>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 1.25,
                mb: 2.5,
              }}
            >
              <DetailStat
                icon={StarRounded}
                label="My rating"
                value={formatMyRating(game.myRating)}
              />
              <DetailStat
                icon={StarRounded}
                label="Community"
                value={formatAverage(game.avgRating)}
                detail={
                  game.usersRated
                    ? `${game.usersRated.toLocaleString('en-US')} ratings`
                    : undefined
                }
              />
              <DetailStat
                icon={PeopleAltRounded}
                label="Players"
                value={game.playersLabel}
              />
              <DetailStat
                icon={AccessTimeRounded}
                label="Play time"
                value={game.playtimeLabel}
              />
              <DetailStat
                icon={EmojiEventsRounded}
                label="Rank"
                value={formatRank(game.rank)}
                detail={game.weight ? `weight ${formatWeight(game.weight)} / 5` : undefined}
              />
              <DetailStat
                icon={PlayArrowRounded}
                label="Plays"
                value={game.plays ? game.plays.toLocaleString('en-US') : '0'}
              />
            </Box>

            {game.comment && (
              <>
                <Divider sx={{ my: 2.5 }} />
                <Typography variant="overline" color="text.secondary">
                  My comment
                </Typography>
                <Paper
                  variant="outlined"
                  sx={{
                    mt: 1,
                    p: 2,
                    borderRadius: 2,
                    backgroundColor: (theme) =>
                      theme.palette.mode === 'dark'
                        ? 'rgba(143,208,173,0.055)'
                        : 'rgba(35,97,77,0.045)',
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: 'pre-wrap', color: 'text.primary' }}
                  >
                    {game.comment}
                  </Typography>
                </Paper>
              </>
            )}

            <Button
              fullWidth
              variant="contained"
              size="large"
              href={game.bggUrl}
              target="_blank"
              rel="noopener noreferrer"
              endIcon={<OpenInNewRounded />}
              sx={{ mt: 3 }}
            >
              View on BoardGameGeek
            </Button>
            <Typography
              variant="caption"
              color="text.secondary"
              sx={{ display: 'block', textAlign: 'center', mt: 1.5 }}
            >
              BGG item #{game.gameId}
            </Typography>
          </Box>
        </>
      )}
    </Drawer>
  );
}
