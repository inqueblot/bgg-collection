// Pulls the collection from BGG and writes public/collection.json.
// Run with `npm run sync`; reads BGG_USERNAME and BGG_TOKEN from .env.local.
import { writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { XMLParser } from 'fast-xml-parser';

const API = 'https://boardgamegeek.com/xmlapi2';
const OUTPUT = new URL('../public/collection.json', import.meta.url);
const THING_BATCH_SIZE = 20;
const MAX_ATTEMPTS = 15;

const { BGG_USERNAME: username, BGG_TOKEN: token } = process.env;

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

async function get(path, params) {
  const url = `${API}/${path}?${new URLSearchParams(params)}`;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(60000),
    });

    // 202: BGG is still preparing the collection. 429: slow down.
    if (response.status === 202 || response.status === 429) {
      console.log(`  BGG says wait (${response.status}), retrying…`);
      await sleep(5000);
      continue;
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error('BGG rejected the token. Check BGG_TOKEN in .env.local.');
    }
    if (!response.ok) throw new Error(`BGG returned HTTP ${response.status}.`);

    const data = parser.parse(await response.text());
    if (data.errors) {
      throw new Error(`BGG: ${data.errors.error?.message ?? 'unknown error'}`);
    }
    if (data.items === undefined) throw new Error('Unexpected response from BGG.');
    return data.items.item ?? [];
  }
  throw new Error('BGG is still not ready. Try again in a few minutes.');
}

// Text nodes are plain strings, or { text } when the element has attributes.
const text = (node) => String(node?.text ?? node ?? '').trim();
const positive = (value) => (Number(value) > 0 ? Number(value) : null);
const count = (value) => Number(value) || 0;

function toItem(item, type) {
  const { stats = {}, status = {} } = item;
  const rating = stats.rating ?? {};
  const rank = rating.ranks?.rank?.find((entry) => entry.type === 'subtype');
  const flag = (name) => status[name] === '1';

  return {
    // collid is unique per entry; objectid repeats if you own two copies.
    id: item.collid,
    gameId: item.objectid,
    type,
    name: text(item.name),
    year: positive(text(item.yearpublished)),
    thumbnail: text(item.thumbnail),
    image: text(item.image),
    myRating: positive(rating.value),
    avgRating: positive(rating.average?.value),
    weight: null,
    usersRated: count(rating.usersrated?.value),
    minPlayers: count(stats.minplayers),
    maxPlayers: count(stats.maxplayers),
    minPlaytime: count(stats.minplaytime),
    maxPlaytime: count(stats.maxplaytime),
    playtime: count(stats.playingtime),
    plays: count(text(item.numplays)),
    rank: positive(rank?.value),
    comment: text(item.comment),
    status: {
      own: flag('own'),
      wishlist: flag('wishlist'),
      wanttoplay: flag('wanttoplay'),
      wanttobuy: flag('wanttobuy'),
      fortrade: flag('fortrade'),
      preordered: flag('preordered'),
      prevowned: flag('prevowned'),
    },
  };
}

// Two requests because BGG labels expansions as base games in a combined one.
async function fetchCollection() {
  const common = { username, stats: 1 };
  console.log(`Fetching ${username}'s base games…`);
  const games = await get('collection', {
    ...common,
    excludesubtype: 'boardgameexpansion',
  });
  console.log('Fetching expansions…');
  const expansions = await get('collection', {
    ...common,
    subtype: 'boardgameexpansion',
  });
  return [
    ...games.map((item) => toItem(item, 'boardgame')),
    ...expansions.map((item) => toItem(item, 'boardgameexpansion')),
  ];
}

// Weight is not part of the collection response, only of /thing.
async function addWeights(items) {
  const ids = [...new Set(items.map((item) => item.gameId))];
  const weights = new Map();

  for (let start = 0; start < ids.length; start += THING_BATCH_SIZE) {
    console.log(`Fetching weights ${start + 1}+ of ${ids.length}…`);
    const batch = ids.slice(start, start + THING_BATCH_SIZE);
    for (const thing of await get('thing', { id: batch.join(','), stats: 1 })) {
      weights.set(
        thing.id,
        positive(thing.statistics?.ratings?.averageweight?.value)
      );
    }
    await sleep(2000);
  }
  for (const item of items) item.weight = weights.get(item.gameId) ?? null;
}

try {
  if (!username || !token) {
    throw new Error('Set BGG_USERNAME and BGG_TOKEN in .env.local (see .env.example).');
  }
  const items = await fetchCollection();
  // Never replace a good file with an empty one.
  if (items.length === 0) throw new Error('BGG returned an empty collection.');
  await addWeights(items);
  await writeFile(
    OUTPUT,
    `${JSON.stringify({ username, syncedAt: Date.now(), items }, null, 1)}\n`
  );
  console.log(`Saved ${items.length} items to public/collection.json`);
} catch (error) {
  console.error(`Sync failed: ${error.message}`);
  process.exitCode = 1;
}
