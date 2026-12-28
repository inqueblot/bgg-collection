import { useMemo, useState } from 'react';
import allGames from './games.json';
import GameDialog from './GameDialog.jsx';
import Shelves from './Shelves.jsx';
import { SORTS, arrange } from './shelf.js';

export default function App() {
  const [search, setSearch] = useState('');
  const [players, setPlayers] = useState(0);
  const [sort, setSort] = useState('name');
  const [openGame, setOpenGame] = useState(null);

  const games = useMemo(
    () => arrange(allGames, { search, players, sort }),
    [search, players, sort]
  );

  return (
    <>
      <header>
        <div>
          <h1>My board games</h1>
          <p aria-live="polite">
            {games.length} {games.length === 1 ? 'game' : 'games'}
            {games.length < allGames.length && ' found'}
          </p>
        </div>
        <input
          type="search"
          aria-label="Search games"
          placeholder="Search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Number of players"
          value={players}
          onChange={(event) => setPlayers(Number(event.target.value))}
        >
          <option value={0}>Any players</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
            <option key={count} value={count}>
              {count} {count === 1 ? 'player' : 'players'}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort by"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          {Object.entries(SORTS).map(([key, { title }]) => (
            <option key={key} value={key}>
              {title}
            </option>
          ))}
        </select>
      </header>

      <main>
        {games.length > 0 ? (
          <Shelves games={games} labelFor={SORTS[sort].label} onOpen={setOpenGame} />
        ) : (
          <p className="empty">No games match. Try another search or player count.</p>
        )}
      </main>

      <footer>
        Data and covers from <a href="https://boardgamegeek.com">BoardGameGeek</a>
      </footer>

      {openGame && <GameDialog game={openGame} onClose={() => setOpenGame(null)} />}
    </>
  );
}
