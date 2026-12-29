import { useLayoutEffect, useRef, useState } from 'react';

export function boxStyle({ box }) {
  return {
    '--w': box.width,
    '--h': box.height,
    '--edge-color': box.edge,
    '--spine': box.spine,
    '--spine-text': box.text,
  };
}

// Styled in style.css. Picked by game, so a title keeps its font in every sort.
const SPINE_FONTS = ['plain', 'roman', 'geometric', 'slab', 'tall', 'script', 'retro'];
// Very long titles only fit in the narrow font.
const spineFont = ({ gameId, name }) =>
  name.length > 40 ? 'tall' : SPINE_FONTS[Number(gameId) % SPINE_FONTS.length];

// BGG doesn't export box depth, so longer games (up to three hours) and longer
// titles get thicker spines. A small nudge per game keeps similar ones apart.
function spineWidth({ gameId, minutes, name }) {
  const time = Math.min(minutes ?? 45, 180) / 6;
  const title = Math.min(name.length, 40) / 2;
  const nudge = (Number(gameId) % 5) * 2;
  // Titles that wrap onto two or three lines need at least this much.
  const room = name.length > 21 ? 56 : name.length > 14 ? 42 : 0;
  return Math.round(Math.max(22 + time + title + nudge, room));
}

export function Cover({ game }) {
  return game.cover ? (
    <img src={game.cover} alt="" loading="lazy" />
  ) : (
    <span className="no-cover">{game.name}</span>
  );
}

/**
 * Boxes wrap onto as many shelves as the width needs, so the paper labels are
 * worked out afterwards from which games landed on which shelf.
 */
export default function Shelves({ games, labelFor, onOpen }) {
  const listRef = useRef(null);
  const [labels, setLabels] = useState([]);

  useLayoutEffect(() => {
    const list = listRef.current;
    const update = () => {
      const shelves = new Map();
      games.forEach((game, index) => {
        const slot = list.children[index];
        const bottom = slot.offsetTop + slot.offsetHeight;
        shelves.set(bottom, [...(shelves.get(bottom) ?? []), game]);
      });
      setLabels([...shelves].map(([top, onShelf]) => ({ top, text: labelFor(onShelf) })));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => observer.disconnect();
  }, [games, labelFor]);

  return (
    <div className="case">
      <ul className="boxes" ref={listRef}>
        {games.map((game) => (
          <li key={game.id} style={{ '--spine-width': spineWidth(game) }}>
            <button
              type="button"
              className="box"
              style={boxStyle(game)}
              title={game.name}
              aria-label={game.name}
              onClick={() => onOpen(game)}
            >
              <span className="front">
                <Cover game={game} />
              </span>
              <span className={`spine ${spineFont(game)}`}>{game.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {labels.map(({ top, text }) => (
        <span key={top} className="label" style={{ top }} aria-hidden="true">
          {text}
        </span>
      ))}
    </div>
  );
}
