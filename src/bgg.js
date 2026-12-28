const COLLECTION_ENDPOINT = 'https://boardgamegeek.com/xmlapi2/collection';
const CACHE_PREFIX = 'bgg-shelf:cache:v1:';
const CACHE_TTL = 6 * 60 * 60 * 1000;
const MAX_CACHED_COLLECTIONS = 4;
const MAX_QUEUE_ATTEMPTS = 18;
const MAX_RATE_LIMIT_ATTEMPTS = 3;

export class BggError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'BggError';
    this.code = code;
    this.details = details;
  }
}

export function normalizeUsername(value) {
  return String(value ?? '').trim().replace(/^@/, '');
}

function sleep(milliseconds, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Request aborted', 'AbortError'));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Request aborted', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, milliseconds);

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function parseRetryAfter(header) {
  if (!header) return 5000;
  const seconds = Number(header);
  if (Number.isFinite(seconds)) return Math.min(Math.max(seconds * 1000, 1000), 30000);
  const date = Date.parse(header);
  if (Number.isFinite(date)) return Math.min(Math.max(date - Date.now(), 1000), 30000);
  return 5000;
}

function getXmlErrorMessage(xmlText) {
  try {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    const message = doc.querySelector('errors > error > message')?.textContent?.trim();
    return message ?? '';
  } catch {
    return '';
  }
}

function isQueuedResponse(text) {
  return /request for this collection has been accepted|try again later|please try again/i.test(
    text.slice(0, 800)
  ) && !text.includes('<items');
}

/**
 * Fetch a collection's XML from BGG.
 *
 * BGG queues collection requests: a 202 means "try again shortly". Rate limits
 * are signalled with a 429. Both are retried here so the UI can stay simple.
 */
export async function fetchCollectionXml(username, token, { signal, onStatus } = {}) {
  if (!token?.trim()) {
    throw new BggError('no-token', 'A BoardGameGeek API token is required.');
  }

  const url = `${COLLECTION_ENDPOINT}?username=${encodeURIComponent(
    username
  )}&stats=1`;

  let queueAttempts = 0;
  let rateLimitAttempts = 0;

  for (;;) {
    onStatus?.({ phase: 'request', attempt: queueAttempts + 1 });

    const timeoutSignal = AbortSignal.timeout(45000);
    const requestSignal = signal
      ? AbortSignal.any([signal, timeoutSignal])
      : timeoutSignal;

    let response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/xml',
          Authorization: `Bearer ${token.trim()}`,
        },
        signal: requestSignal,
      });
    } catch (error) {
      if (signal?.aborted) throw new DOMException('Request aborted', 'AbortError');
      if (error?.name === 'TimeoutError') {
        throw new BggError(
          'network',
          'BoardGameGeek took too long to respond. Please try again.'
        );
      }
      throw new BggError(
        'network',
        "Couldn't reach BoardGameGeek. Check your connection and try again."
      );
    }

    if (response.status === 202) {
      queueAttempts += 1;
      if (queueAttempts > MAX_QUEUE_ATTEMPTS) {
        throw new BggError(
          'queued-timeout',
          'BGG is still preparing this collection. Wait a moment, then try again.'
        );
      }
      const waitMs = Math.min(2000 + queueAttempts * 400, 7000);
      onStatus?.({
        phase: 'queued',
        attempt: queueAttempts,
        maxAttempts: MAX_QUEUE_ATTEMPTS,
        waitMs,
      });
      await sleep(waitMs, signal);
      continue;
    }

    if (response.status === 429) {
      rateLimitAttempts += 1;
      if (rateLimitAttempts > MAX_RATE_LIMIT_ATTEMPTS) {
        throw new BggError(
          'rate-limit',
          'BoardGameGeek is rate limiting requests. Wait a minute, then try again.'
        );
      }
      const waitMs = parseRetryAfter(response.headers.get('retry-after'));
      onStatus?.({
        phase: 'rate-limited',
        attempt: rateLimitAttempts,
        waitMs,
      });
      await sleep(waitMs, signal);
      continue;
    }

    const text = await response.text();

    if (response.status === 401 || response.status === 403) {
      throw new BggError(
        'auth',
        'BoardGameGeek rejected this API token. Add a valid token and try again.',
        { status: response.status }
      );
    }

    if (!response.ok) {
      const bggMessage = getXmlErrorMessage(text);
      if (/invalid username/i.test(bggMessage)) {
        throw new BggError(
          'invalid-user',
          `BGG couldn't find a user named “${username}”. Check the spelling and try again.`
        );
      }
      throw new BggError(
        'http',
        bggMessage || `BoardGameGeek returned HTTP ${response.status}.`,
        { status: response.status }
      );
    }

    if (isQueuedResponse(text)) {
      queueAttempts += 1;
      if (queueAttempts > MAX_QUEUE_ATTEMPTS) {
        throw new BggError(
          'queued-timeout',
          'BGG is still preparing this collection. Wait a moment, then try again.'
        );
      }
      const waitMs = Math.min(2000 + queueAttempts * 400, 7000);
      onStatus?.({
        phase: 'queued',
        attempt: queueAttempts,
        maxAttempts: MAX_QUEUE_ATTEMPTS,
        waitMs,
      });
      await sleep(waitMs, signal);
      continue;
    }

    const bggMessage = getXmlErrorMessage(text);
    if (bggMessage) {
      if (/invalid username/i.test(bggMessage)) {
        throw new BggError(
          'invalid-user',
          `BGG couldn't find a user named “${username}”. Check the spelling and try again.`
        );
      }
      throw new BggError('bgg', bggMessage);
    }

    if (!text.trim()) {
      throw new BggError('http', 'BoardGameGeek returned an empty response.');
    }

    return text;
  }
}

function directChild(element, localName) {
  return Array.from(element?.children ?? []).find(
    (child) => child.localName === localName
  );
}

function numberOrNull(value) {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : null;
}

function integerOrZero(value) {
  const number = Number.parseInt(value, 10);
  return Number.isFinite(number) ? number : 0;
}

function isFlagSet(element, name) {
  return element?.getAttribute(name) === '1';
}

export function parseCollectionXml(xmlText) {
  const doc = new DOMParser().parseFromString(xmlText, 'application/xml');

  if (doc.querySelector('parsererror')) {
    throw new BggError(
      'parse',
      "BoardGameGeek returned data this page couldn't read. Please try again."
    );
  }

  const errorMessage = doc
    .querySelector('errors > error > message')
    ?.textContent?.trim();
  if (errorMessage) {
    throw new BggError('bgg', errorMessage);
  }

  const itemsElement = doc.querySelector('items');
  if (!itemsElement) {
    throw new BggError('parse', 'BoardGameGeek returned an unexpected response.');
  }

  return Array.from(itemsElement.children)
    .filter((element) => element.localName === 'item')
    .map((item) => {
      const objectId = item.getAttribute('objectid') ?? item.getAttribute('collid');
      const type =
        item.getAttribute('subtype') === 'boardgameexpansion'
          ? 'boardgameexpansion'
          : 'boardgame';
      const stats = directChild(item, 'stats');
      const rating = directChild(stats, 'rating');
      const status = directChild(item, 'status');

      const myRating = numberOrNull(rating?.getAttribute('value'));
      const average = numberOrNull(directChild(rating, 'average')?.getAttribute('value'));
      const bayesaverage = numberOrNull(
        directChild(rating, 'bayesaverage')?.getAttribute('value')
      );
      const weight = numberOrNull(
        directChild(rating, 'averageweight')?.getAttribute('value')
      );

      let rank = null;
      const ranks = Array.from(rating?.querySelectorAll('rank') ?? []);
      if (ranks.length > 0) {
        const preferred =
          ranks.find((entry) => entry.getAttribute('name') === type) ??
          ranks.find((entry) => entry.getAttribute('type') === 'subtype') ??
          ranks[0];
        rank = numberOrNull(preferred.getAttribute('value'));
      }

      return {
        id: String(objectId ?? ''),
        name: directChild(item, 'name')?.textContent?.trim() ?? 'Untitled game',
        year: numberOrNull(directChild(item, 'yearpublished')?.textContent),
        type,
        thumbnail: directChild(item, 'thumbnail')?.textContent?.trim() ?? '',
        image: directChild(item, 'image')?.textContent?.trim() ?? '',
        myRating: myRating && myRating > 0 ? myRating : null,
        avgRating: average && average > 0 ? average : null,
        bayesaverage: bayesaverage && bayesaverage > 0 ? bayesaverage : null,
        weight: weight && weight > 0 ? weight : null,
        usersRated: integerOrZero(
          directChild(rating, 'usersrated')?.getAttribute('value')
        ),
        minPlayers: integerOrZero(stats?.getAttribute('minplayers')),
        maxPlayers: integerOrZero(stats?.getAttribute('maxplayers')),
        minPlaytime: integerOrZero(stats?.getAttribute('minplaytime')),
        maxPlaytime: integerOrZero(stats?.getAttribute('maxplaytime')),
        playtime: integerOrZero(stats?.getAttribute('playingtime')),
        plays: integerOrZero(directChild(item, 'numplays')?.textContent),
        rank,
        comment: directChild(item, 'comment')?.textContent?.trim() ?? '',
        status: {
          own: isFlagSet(status, 'own'),
          wishlist: isFlagSet(status, 'wishlist'),
          wanttoplay: isFlagSet(status, 'wanttoplay'),
          wanttobuy: isFlagSet(status, 'wanttobuy'),
          fortrade: isFlagSet(status, 'fortrade'),
          preordered: isFlagSet(status, 'preordered'),
          prevowned: isFlagSet(status, 'prevowned'),
        },
      };
    });
}

export function readCache(username) {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${username.toLowerCase()}`);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry || !Array.isArray(entry.items) || !entry.savedAt) return null;
    if (Date.now() - entry.savedAt > CACHE_TTL) return null;
    return entry;
  } catch {
    return null;
  }
}

export function writeCache(username, items) {
  const key = `${CACHE_PREFIX}${username.toLowerCase()}`;
  const entry = { savedAt: Date.now(), items };

  try {
    localStorage.setItem(key, JSON.stringify(entry));
    pruneCaches(key);
  } catch {
    // Storage can be full or disabled (private mode). The app still works live.
    try {
      pruneCaches(key, 1);
      localStorage.setItem(key, JSON.stringify(entry));
    } catch {
      // Ignore cache failures.
    }
  }
}

function pruneCaches(keepKey, keepCount = MAX_CACHED_COLLECTIONS) {
  try {
    const entries = [];
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith(CACHE_PREFIX) || key === keepKey) continue;
      let savedAt = 0;
      try {
        savedAt = JSON.parse(localStorage.getItem(key))?.savedAt ?? 0;
      } catch {
        savedAt = 0;
      }
      entries.push({ key, savedAt });
    }

    entries
      .sort((a, b) => b.savedAt - a.savedAt)
      .slice(keepCount - 1)
      .forEach(({ key }) => localStorage.removeItem(key));
  } catch {
    // Storage may not be available; nothing to prune.
  }
}
