// Turns the BGG export (collection.xml) into src/games.json: owned games only.
// Covers are downloaded once into public/covers/ and measured for the shelf.
// Runs automatically before `npm run dev` and `npm run build`.
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { XMLParser } from 'fast-xml-parser';
import sharp from 'sharp';

const ROOT = new URL('../', import.meta.url);
const COVERS = new URL('public/covers/', ROOT);
const NO_COVER = { width: 1, height: 1, edge: '#6b7075', spine: '#3c4146', text: '#fff' };

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  textNodeName: 'text',
  parseTagValue: false,
  htmlEntities: true,
  // The entity limits guard against hostile XML; a big collection exceeds them.
  processEntities: {
    enabled: true,
    maxTotalExpansions: Infinity,
    maxExpandedLength: Infinity,
  },
  isArray: (name) => name === 'item' || name === 'rank',
});

// Text nodes are plain strings, or { text } when the element has attributes.
const text = (node) => String(node?.text ?? node ?? '').trim();
const positive = (value) => (Number(value) > 0 ? Number(value) : null);

function toGame({ stats = {}, ...item }) {
  const rating = stats.rating ?? {};
  const rank = rating.ranks?.rank?.find((entry) => entry.type === 'subtype');
  return {
    // collid is unique per copy; objectid repeats if you own two.
    id: item.collid,
    gameId: item.objectid,
    name: text(item.name),
    year: positive(text(item.yearpublished)),
    minPlayers: positive(stats.minplayers),
    maxPlayers: positive(stats.maxplayers),
    minutes: positive(stats.maxplaytime) ?? positive(stats.playingtime),
    myRating: positive(rating.value),
    bggRating: positive(rating.average?.value),
    rank: positive(rank?.value),
    plays: Number(text(item.numplays)) || 0,
    comment: text(item.comment),
  };
}

async function downloadCover(url, file) {
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  await writeFile(file, Buffer.from(await response.arrayBuffer()));
}

const hex = (rgb) =>
  `#${rgb.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`;

function readableText(rgb) {
  const [r, g, b] = rgb
    .map((value) => value / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? '#000' : '#fff';
}

// Box proportions, the average colour (box sides) and the main colour (spine).
async function measureCover(file) {
  const image = sharp(await readFile(file));
  const { width, height } = await image.metadata();
  const pixels = await image
    .resize(24, 24, { fit: 'fill' })
    .flatten()
    .toColourspace('srgb')
    .raw()
    .toBuffer();

  const total = [0, 0, 0];
  const groups = new Map();
  for (let i = 0; i < pixels.length; i += 3) {
    const rgb = [...pixels.subarray(i, i + 3)];
    // Group similar pixels, favouring vivid ones over greys.
    const high = Math.max(...rgb);
    const weight = 0.15 + ((high - Math.min(...rgb)) / 255) * (high / 255);
    const key = rgb.map((value) => value >> 5).join();
    const group = groups.get(key) ?? { weight: 0, sum: [0, 0, 0] };
    group.weight += weight;
    rgb.forEach((value, channel) => {
      total[channel] += value;
      group.sum[channel] += value * weight;
    });
    groups.set(key, group);
  }
  const main = [...groups.values()].sort((a, b) => b.weight - a.weight)[0];
  const spine = main.sum.map((value) => value / main.weight);

  // Every box gets the same area; extreme shapes are reined in to fit a shelf.
  const side = Math.sqrt(Math.min(1.5, Math.max(0.62, width / height)));
  return {
    width: Number(side.toFixed(3)),
    height: Number((1 / side).toFixed(3)),
    edge: hex(total.map((value) => value / (pixels.length / 3))),
    spine: hex(spine),
    text: readableText(spine),
  };
}

async function addCover(game, url) {
  const file = new URL(`${game.gameId}.jpg`, COVERS);
  try {
    if (!url) throw new Error('BGG has no cover');
    if (!existsSync(file)) await downloadCover(url, file);
    return { ...game, cover: `covers/${game.gameId}.jpg`, box: await measureCover(file) };
  } catch (error) {
    console.warn(`No cover for ${game.name}: ${error.message}`);
    return { ...game, cover: null, box: NO_COVER };
  }
}

const { items } = parser.parse(await readFile(new URL('collection.xml', ROOT), 'utf8'));
if (!items?.item) throw new Error('collection.xml is not a BGG collection export.');

await mkdir(COVERS, { recursive: true });
const owned = items.item.filter((item) => item.status?.own === '1');
const games = [];
for (let start = 0; start < owned.length; start += 8) {
  const batch = owned.slice(start, start + 8);
  games.push(
    ...(await Promise.all(batch.map((item) => addCover(toGame(item), text(item.thumbnail)))))
  );
}
await writeFile(fileURLToPath(new URL('src/games.json', ROOT)), JSON.stringify(games));
console.log(`Shelved ${games.length} owned games from collection.xml`);
