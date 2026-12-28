import { Box, Chip, Tooltip, Typography } from '@mui/material';
import { getStatusSummary } from '../game.js';

const chipSx = {
  height: 21,
  fontSize: 10.5,
  '& .MuiChip-label': { px: 1, fontWeight: 700, letterSpacing: '0.01em' },
};

export default function StatusBadges({
  item,
  max = 2,
  showAll = false,
  emptyLabel = '—',
}) {
  const statuses = showAll
    ? item.statusLabels
    : getStatusSummary(item);

  if (statuses.length === 0) {
    return (
      <Typography variant="caption" color="text.disabled">
        {emptyLabel}
      </Typography>
    );
  }

  const visible = statuses.slice(0, max);
  const hidden = statuses.slice(max);

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap' }}>
      {visible.map(({ key, short, label, color }) => (
        <Chip
          key={key}
          label={short}
          color={color}
          size="small"
          variant="outlined"
          sx={chipSx}
          aria-label={label}
        />
      ))}
      {hidden.length > 0 && (
        <Tooltip title={hidden.map(({ label }) => label).join(', ')}>
          <Chip
            label={`+${hidden.length}`}
            size="small"
            variant="outlined"
            sx={{ ...chipSx, color: 'text.secondary' }}
          />
        </Tooltip>
      )}
    </Box>
  );
}

export function StatusLegend({ item }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
      {item.statusLabels.map(({ key, label, color }) => (
        <Chip
          key={key}
          label={label}
          color={color}
          size="small"
          sx={{ height: 26, fontSize: 11.5, '& .MuiChip-label': { px: 1.4 } }}
        />
      ))}
    </Box>
  );
}
