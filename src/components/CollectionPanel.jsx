import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import SearchRounded from '@mui/icons-material/SearchRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import FilterAltOffRounded from '@mui/icons-material/FilterAltOffRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import SearchOffRounded from '@mui/icons-material/SearchOffRounded';
import StarRounded from '@mui/icons-material/StarRounded';
import { DataGrid, useGridApiRef } from '@mui/x-data-grid';
import StatusBadges from './StatusBadges.jsx';
import { GameCover } from './GameCover.jsx';
import {
  STATUS_META,
  formatAverage,
  formatMyRating,
  formatRank,
  formatWeight,
  normalizeSearch,
} from '../game.js';

const numberCell = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  width: '100%',
};

function nullableNumberComparator(direction) {
  return (a, b) => {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    return direction === 'asc' ? a - b : b - a;
  };
}

function NoRowsOverlay() {
  return (
    <Stack
      spacing={1}
      sx={{ p: 4, height: '100%', color: 'text.secondary', textAlign: 'center', alignItems: 'center', justifyContent: 'center' }}
    >
      <SearchOffRounded sx={{ fontSize: 34, opacity: 0.6 }} />
      <Typography variant="subtitle1" color="text.primary">
        No games match these filters
      </Typography>
      <Typography variant="body2">
        Try a different search, status, or type.
      </Typography>
    </Stack>
  );
}

function GameNameCell({ item, onOpen }) {
  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.75,
        minWidth: 0,
        width: '100%',
      }}
    >
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Box
          component="button"
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpen();
          }}
          title={item.name}
          sx={{
            all: 'unset',
            boxSizing: 'border-box',
            display: 'block',
            maxWidth: '100%',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.875rem',
            lineHeight: 1.35,
            color: 'text.primary',
            borderRadius: 0.5,
            '&:hover': { color: 'primary.main' },
            '&:focus-visible': {
              outline: '2px solid',
              outlineColor: 'primary.main',
              outlineOffset: 2,
            },
          }}
        >
          {item.name}
        </Box>
        <Typography
          variant="caption"
          color="text.secondary"
          noWrap
          sx={{ display: 'block', mt: 0.25, maxWidth: '100%' }}
        >
          {item.comment
            ? item.comment
            : item.isExpansion
              ? 'Expansion'
              : 'Base game'}
        </Typography>
      </Box>
      <Tooltip title="Open on BoardGameGeek">
        <IconButton
          component="a"
          href={item.bggUrl}
          target="_blank"
          rel="noopener noreferrer"
          size="small"
          onClick={(event) => event.stopPropagation()}
          aria-label={`Open ${item.name} on BoardGameGeek`}
          sx={{
            flexShrink: 0,
            opacity: { xs: 1, md: 0 },
            transition: 'opacity 120ms ease',
            '.MuiDataGrid-row:hover &': { opacity: 1 },
            '&:focus-visible': { opacity: 1 },
          }}
        >
          <OpenInNewRounded sx={{ fontSize: 15 }} />
        </IconButton>
      </Tooltip>
    </Box>
  );
}

function RatingCell({ value }) {
  if (value == null) {
    return (
      <Box sx={{ ...numberCell, color: 'text.disabled' }}>—</Box>
    );
  }
  return (
    <Box sx={{ ...numberCell, gap: 0.4, fontWeight: 600 }}>
      <StarRounded sx={{ fontSize: 14, color: 'warning.main' }} />
      {formatMyRating(value)}
    </Box>
  );
}

export default function CollectionPanel({
  items,
  loading,
  username,
  onRefresh,
  onOpenDetails,
  onExported,
}) {
  const theme = useTheme();
  const apiRef = useGridApiRef();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [paginationModel, setPaginationModel] = useState({
    page: 0,
    pageSize: 25,
  });

  // Three tiers keep the visible columns inside the grid instead of forcing a
  // long sideways scroll: phones, tablets, laptops. `showRank` is a separate
  // query because the rank column only fits once there is room to spare.
  const isCompact = useMediaQuery(theme.breakpoints.down('sm'));
  const isNarrow = useMediaQuery(theme.breakpoints.down('md'));
  const isWide = useMediaQuery(theme.breakpoints.down('lg'));
  const showRank = useMediaQuery('(min-width: 1280px)');

  useEffect(() => {
    setQuery('');
    setStatus('all');
    setType('all');
    setPaginationModel((current) => ({ ...current, page: 0 }));
  }, [username]);

  useEffect(() => {
    setPaginationModel((current) => ({ ...current, page: 0 }));
  }, [query, status, type, items]);

  const baseRows = useMemo(() => {
    const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      if (type !== 'all' && item.type !== type) return false;
      return terms.every((term) => item.searchText.includes(term));
    });
  }, [items, query, type]);

  const counts = useMemo(() => {
    const result = { all: baseRows.length };
    for (const { key } of STATUS_META) {
      result[key] = baseRows.filter((item) => item.status[key]).length;
    }
    return result;
  }, [baseRows]);

  const rows = useMemo(() => {
    if (status === 'all') return baseRows;
    return baseRows.filter((item) => item.status[status]);
  }, [baseRows, status]);

  const columns = useMemo(
    () => [
      {
        field: 'cover',
        headerName: '',
        width: 64,
        align: 'center',
        sortable: false,
        filterable: false,
        disableColumnMenu: true,
        disableExport: true,
        renderCell: ({ row }) => <GameCover item={row} size={42} />,
      },
      {
        field: 'name',
        headerName: 'Game',
        flex: 1,
        minWidth: isWide ? 150 : 220,
        renderCell: ({ row }) => (
          <GameNameCell item={row} onOpen={() => onOpenDetails(row)} />
        ),
      },
      {
        field: 'year',
        headerName: 'Year',
        width: 76,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        getSortComparator: nullableNumberComparator,
        valueFormatter: (value) => value || '—',
        renderCell: ({ row }) => (
          <Box sx={numberCell}>{row.year || '—'}</Box>
        ),
      },
      {
        field: 'myRating',
        headerName: 'My rating',
        width: 98,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        getSortComparator: nullableNumberComparator,
        valueFormatter: (value) => formatMyRating(value),
        renderCell: ({ row }) => <RatingCell value={row.myRating} />,
      },
      {
        field: 'avgRating',
        headerName: 'Community',
        width: 104,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        getSortComparator: nullableNumberComparator,
        valueFormatter: (value) => formatAverage(value),
        renderCell: ({ row }) => (
          <Box
            sx={{
              ...numberCell,
              color: row.avgRating == null ? 'text.disabled' : 'text.secondary',
            }}
          >
            {formatAverage(row.avgRating)}
          </Box>
        ),
      },
      {
        field: 'weight',
        headerName: 'Weight',
        width: 88,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        getSortComparator: nullableNumberComparator,
        valueFormatter: (value) => formatWeight(value),
        renderCell: ({ row }) => (
          <Box sx={numberCell}>
            {row.weight == null ? (
              <Box component="span" sx={{ color: 'text.disabled' }}>
                —
              </Box>
            ) : (
              <>
                {formatWeight(row.weight)}
                <Box
                  component="span"
                  sx={{ color: 'text.disabled', ml: 0.3, fontSize: 11 }}
                >
                  /5
                </Box>
              </>
            )}
          </Box>
        ),
      },
      {
        field: 'players',
        headerName: 'Players',
        width: 86,
        align: 'right',
        headerAlign: 'right',
        valueGetter: (value, row) => row.playersLabel,
        renderCell: ({ row }) => (
          <Box sx={numberCell}>{row.playersLabel}</Box>
        ),
      },
      {
        field: 'playtime',
        headerName: 'Time',
        width: 102,
        align: 'right',
        headerAlign: 'right',
        valueGetter: (value, row) => row.playtimeLabel,
        renderCell: ({ row }) => (
          <Box sx={{ ...numberCell, color: 'text.secondary' }}>
            {row.playtimeLabel}
          </Box>
        ),
      },
      {
        field: 'plays',
        headerName: 'Plays',
        width: 72,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        getSortComparator: nullableNumberComparator,
        valueFormatter: (value) => (value == null ? '0' : String(value)),
        renderCell: ({ row }) => (
          <Box
            sx={{
              ...numberCell,
              color: row.plays > 0 ? 'text.primary' : 'text.disabled',
            }}
          >
            {row.plays || 0}
          </Box>
        ),
      },
      {
        field: 'rank',
        headerName: 'Rank',
        width: 82,
        type: 'number',
        align: 'right',
        headerAlign: 'right',
        getSortComparator: nullableNumberComparator,
        valueFormatter: (value) => (value == null ? '—' : String(value)),
        renderCell: ({ row }) => (
          <Box
            sx={{
              ...numberCell,
              color: row.rank == null ? 'text.disabled' : 'text.secondary',
            }}
          >
            {formatRank(row.rank)}
          </Box>
        ),
      },
      {
        field: 'status',
        headerName: 'Status',
        width: 176,
        valueGetter: (value, row) =>
          row.statusLabels.map(({ label }) => label).join('; '),
        renderCell: ({ row }) => <StatusBadges item={row} max={2} />,
      },
    ],
    [onOpenDetails, isWide]
  );

  const tierVisibility = useMemo(
    () => ({
      year: !isCompact,
      avgRating: !isNarrow,
      weight: !isNarrow,
      players: !isCompact,
      playtime: !isNarrow,
      plays: !isNarrow,
      rank: showRank,
      status: !isWide,
    }),
    [isCompact, isNarrow, isWide, showRank]
  );

  // Column menus and the "Manage columns" panel are user-driven, so keep their
  // changes on top of the responsive defaults. A breakpoint change resets the
  // overrides, which keeps the automatic layout intact after a resize.
  const [columnOverrides, setColumnOverrides] = useState({});

  useEffect(() => {
    setColumnOverrides({});
  }, [tierVisibility]);

  const columnVisibilityModel = useMemo(
    () => ({ ...tierVisibility, ...columnOverrides }),
    [tierVisibility, columnOverrides]
  );

  const handleColumnVisibilityChange = useCallback(
    (model) => {
      const next = {};
      for (const field of Object.keys(tierVisibility)) {
        // A field that is absent from the model is visible by default.
        const desired = Object.prototype.hasOwnProperty.call(model, field)
          ? model[field] !== false
          : true;
        if (desired !== tierVisibility[field]) next[field] = desired;
      }
      setColumnOverrides(next);
    },
    [tierVisibility]
  );

  const activeFilters = query.trim() !== '' || status !== 'all' || type !== 'all';

  const resetFilters = () => {
    setQuery('');
    setStatus('all');
    setType('all');
  };

  const exportCsv = useCallback(() => {
    const safeUser =
      (username || 'collection')
        .replace(/[^\w.-]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'collection';
    apiRef.current?.exportDataAsCsv({
      // MUI appends `.csv` itself, so the name here must not include it.
      fileName: `bgg-${safeUser}`,
      utf8WithBom: true,
      allColumns: true,
      includeColumnGroupsHeaders: true,
    });
    onExported?.();
  }, [apiRef, username, onExported]);

  return (
    <Paper
      variant="outlined"
      sx={{
        overflow: 'hidden',
        backgroundColor: (currentTheme) =>
          currentTheme.palette.mode === 'dark'
            ? 'rgba(23, 31, 26, 0.82)'
            : 'rgba(253, 250, 243, 0.88)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1.25,
          p: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <TextField
          size="small"
          placeholder="Search games or comments…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          sx={{
            flex: { xs: '1 1 100%', sm: '1 1 260px', md: '0 1 340px' },
            maxWidth: { md: 380 },
          }}
          slotProps={{
            htmlInput: { 'aria-label': 'Search collection' },
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: query ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    edge="end"
                  >
                    <CloseRounded fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />

        <TextField
          select
          size="small"
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          sx={{ minWidth: 156 }}
        >
          <MenuItem value="all">All statuses ({counts.all})</MenuItem>
          {STATUS_META.map(({ key, label }) => (
            <MenuItem key={key} value={key}>
              {label} ({counts[key]})
            </MenuItem>
          ))}
        </TextField>

        <TextField
          select
          size="small"
          label="Type"
          value={type}
          onChange={(event) => setType(event.target.value)}
          sx={{ minWidth: 146 }}
        >
          <MenuItem value="all">All types ({items.length})</MenuItem>
          <MenuItem value="boardgame">
            Base games ({items.filter((item) => !item.isExpansion).length})
          </MenuItem>
          <MenuItem value="boardgameexpansion">
            Expansions ({items.filter((item) => item.isExpansion).length})
          </MenuItem>
        </TextField>

        <Box sx={{ flex: 1 }} />

        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: { xs: 'none', md: 'block' }, whiteSpace: 'nowrap' }}
        >
          {rows.length.toLocaleString('en-US')} of{' '}
          {items.length.toLocaleString('en-US')}
        </Typography>

        {activeFilters && (
          <Button
            size="small"
            onClick={resetFilters}
            startIcon={<FilterAltOffRounded fontSize="small" />}
            color="inherit"
          >
            Clear
          </Button>
        )}

        <Tooltip title="Refresh collection">
          <span>
            <IconButton
              onClick={onRefresh}
              disabled={loading}
              aria-label="Refresh collection"
            >
              <RefreshRounded />
            </IconButton>
          </span>
        </Tooltip>

        <Tooltip title="Export as CSV (all columns, current filters)">
          <span>
            <IconButton
              onClick={exportCsv}
              disabled={rows.length === 0}
              aria-label="Export CSV"
            >
              <DownloadRounded />
            </IconButton>
          </span>
        </Tooltip>
      </Box>

      <DataGrid
        apiRef={apiRef}
        rows={rows}
        columns={columns}
        loading={loading}
        rowHeight={66}
        columnHeaderHeight={46}
        pagination
        pageSizeOptions={[10, 25, 50, 100]}
        paginationModel={paginationModel}
        onPaginationModelChange={setPaginationModel}
        initialState={{
          sorting: { sortModel: [{ field: 'name', sort: 'asc' }] },
        }}
        columnVisibilityModel={columnVisibilityModel}
        onColumnVisibilityModelChange={handleColumnVisibilityChange}
        disableRowSelectionOnClick
        disableColumnMenu={false}
        onRowClick={(params) => onOpenDetails(params.row)}
        slots={{
          noRowsOverlay: NoRowsOverlay,
          noResultsOverlay: NoRowsOverlay,
        }}
        aria-label="Board game collection"
        sx={{
          height: 'clamp(440px, 64vh, 720px)',
          '& .MuiDataGrid-columnSeparator': { opacity: 0 },
          '& .MuiDataGrid-cell:focus': { outline: 'none' },
        }}
      />
    </Paper>
  );
}
