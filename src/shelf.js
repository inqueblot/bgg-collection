// Ignores case and accents, so "orleans" finds "Orléans".
export function normalizeSearch(text) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export const formatRange = (low, high) => (low === high ? `${low}` : `${low} – ${high}`);

const known = (games, field) => games.map((game) => game[field]).filter(Boolean);
const spread = (values) => formatRange(Math.min(...values), Math.max(...values));
const initial = ({ name }) =>
  (normalizeSearch(name).match(/[\p{L}\p{N}]/u)?.[0] ?? '#').toUpperCase();

const byName = (a, b) => a.name.localeCompare(b.name, 'en', { ignorePunctuation: true });

// Each sort also says how to label a shelf, given the games standing on it.
export const SORTS = {
  name: {
    title: 'By name',
    compare: byName,
    label: (games) => formatRange(initial(games[0]), initial(games.at(-1))),
  },
  rating: {
    title: 'By my rating',
    compare: (a, b) => (b.myRating ?? 0) - (a.myRating ?? 0),
    label: (games) => {
      const ratings = known(games, 'myRating');
      if (ratings.length === 0) return 'Not rated yet';
      return `Rated ${spread(ratings)}${ratings.length < games.length ? ', then unrated' : ''}`;
    },
  },
  plays: {
    title: 'Most played',
    compare: (a, b) => b.plays - a.plays,
    label: (games) => {
      const plays = games.map((game) => game.plays);
      const most = Math.max(...plays);
      if (most === 0) return 'No plays yet';
      return `${spread(plays)} ${most === 1 ? 'play' : 'plays'}`;
    },
  },
  time: {
    title: 'Shortest first',
    compare: (a, b) => (a.minutes ?? Infinity) - (b.minutes ?? Infinity) || 0,
    label: (games) => {
      const minutes = known(games, 'minutes');
      return minutes.length ? `${spread(minutes)} min` : 'Time unknown';
    },
  },
  year: {
    title: 'Newest first',
    compare: (a, b) => (b.year ?? 0) - (a.year ?? 0),
    label: (games) => {
      const years = known(games, 'year');
      return years.length ? spread(years) : 'Year unknown';
    },
  },
};

export function arrange(games, { search, players, sort }) {
  const term = normalizeSearch(search);
  return games
    .filter((game) => normalizeSearch(game.name).includes(term))
    .filter((game) => !players || (game.minPlayers <= players && game.maxPlayers >= players))
    .sort((a, b) => SORTS[sort].compare(a, b) || byName(a, b));
}
