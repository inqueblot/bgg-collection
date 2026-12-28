export const STATUS_META = [
  { key: 'own', label: 'Owned', short: 'Owned', color: 'success' },
  { key: 'wishlist', label: 'Wishlist', short: 'Wishlist', color: 'secondary' },
  { key: 'wanttoplay', label: 'Want to play', short: 'Want to play', color: 'info' },
  { key: 'wanttobuy', label: 'Want to buy', short: 'Want to buy', color: 'secondary' },
  { key: 'fortrade', label: 'For trade', short: 'For trade', color: 'warning' },
  { key: 'preordered', label: 'Preordered', short: 'Preordered', color: 'primary' },
  { key: 'prevowned', label: 'Previously owned', short: 'Prev. owned', color: 'default' },
];

export const EMPTY_STATUS = Object.fromEntries(STATUS_META.map(({ key }) => [key, false]));

export function normalizeSearch(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function normalizeImageUrl(value) {
  const url = String(value ?? '').trim();
  if (!url) return '';
  if (url.startsWith('//')) return `https:${url}`;
  return url;
}

export function formatPlayers(min, max) {
  if (!min && !max) return '—';
  if (!max) return String(min);
  if (!min || min === max) return String(max);
  return `${min}–${max}`;
}

export function formatPlaytime(min, max, total) {
  const lo = Number(min) || 0;
  const hi = Number(max) || Number(total) || 0;
  if (!lo && !hi) return '—';
  if (lo && hi && lo !== hi) return `${lo}–${hi} min`;
  return `${hi || lo} min`;
}

export function formatMyRating(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const number = Number(value);
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}

export function formatAverage(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return Number(value).toFixed(2);
}

export function formatWeight(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return Number(value).toFixed(1);
}

export function formatRank(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `#${Number(value).toLocaleString('en-US')}`;
}

export function formatRelativeTime(timestamp) {
  if (!timestamp) return '';
  const seconds = Math.max(0, Math.round((Date.now() - timestamp) / 1000));
  if (seconds < 45) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

export function getInitials(name) {
  const ignored = new Set(['the', 'a', 'an', 'of', 'and', 'to']);
  const words = String(name ?? '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word && !ignored.has(word.toLowerCase()));
  const first = words[0]?.[0] ?? '?';
  const second = words[1]?.[0] ?? '';
  return `${first}${second}`.toUpperCase();
}

export function getCoverHue(name) {
  let hash = 0;
  for (const character of String(name ?? '')) {
    hash = (hash * 31 + character.codePointAt(0)) % 360;
  }
  return hash;
}

/**
 * Add the derived fields the UI relies on to a raw collection item.
 * Used for both collection.json and the demo collection.
 */
export function enrichItem(raw) {
  const type = raw.type === 'boardgameexpansion' ? 'boardgameexpansion' : 'boardgame';
  const isExpansion = type === 'boardgameexpansion';
  const status = { ...EMPTY_STATUS, ...(raw.status ?? {}) };
  const statusLabels = STATUS_META.filter(({ key }) => status[key]);
  const name = String(raw.name ?? '').trim() || 'Untitled game';
  const year = Number(raw.year) || null;
  const gameId = String(raw.gameId ?? raw.id);
  const comment = String(raw.comment ?? '').trim();

  return {
    ...raw,
    id: String(raw.id),
    gameId,
    name,
    year,
    type,
    isExpansion,
    thumbnail: normalizeImageUrl(raw.thumbnail),
    image: normalizeImageUrl(raw.image),
    comment,
    status,
    statusLabels,
    playersLabel: formatPlayers(raw.minPlayers, raw.maxPlayers),
    playtimeLabel: formatPlaytime(raw.minPlaytime, raw.maxPlaytime, raw.playtime),
    bggUrl: `https://boardgamegeek.com/${isExpansion ? 'boardgameexpansion' : 'boardgame'}/${gameId}`,
    searchText: normalizeSearch(
      [
        name,
        year,
        comment,
        isExpansion ? 'expansion' : 'base game',
        ...statusLabels.map(({ label }) => label),
      ]
        .filter(Boolean)
        .join(' ')
    ),
  };
}

export function getStatusSummary(item) {
  const otherStatuses = item.statusLabels.filter(({ key }) => key !== 'own');
  return otherStatuses.length > 0 ? otherStatuses : item.statusLabels;
}
