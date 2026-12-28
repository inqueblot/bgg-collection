import { useEffect, useRef } from 'react';
import { Cover, boxStyle } from './Shelves.jsx';
import { formatRange } from './shelf.js';

export default function GameDialog({ game, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const facts = {
    Players: game.minPlayers ? formatRange(game.minPlayers, game.maxPlayers) : 'Unknown',
    Time: game.minutes ? `${game.minutes} min` : 'Unknown',
    'My rating': game.myRating ?? 'Not rated',
    'BGG rating': game.bggRating?.toFixed(1) ?? 'None',
    Plays: game.plays,
    'BGG rank': game.rank ? `#${game.rank.toLocaleString('en-US')}` : 'Unranked',
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="game-name"
      onCancel={onClose}
      // The dialog's content fills it, so a click on the element is the backdrop.
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="details">
        <div className="alcove">
          <div className="box" style={boxStyle(game)}>
            <span className="front">
              <Cover game={game} />
            </span>
          </div>
        </div>
        <div className="info">
          <h2 id="game-name">{game.name}</h2>
          <p>{game.year}</p>
          <dl>
            {Object.entries(facts).map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {game.comment && <blockquote>{game.comment}</blockquote>}
          <a
            href={`https://boardgamegeek.com/boardgame/${game.gameId}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on BoardGameGeek
          </a>
        </div>
      </div>
      <button type="button" className="close" aria-label="Close" onClick={onClose}>
        ×
      </button>
    </dialog>
  );
}
