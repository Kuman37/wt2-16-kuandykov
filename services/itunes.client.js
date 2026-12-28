const cache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

function cacheKey(term) {
  return term.trim().toLowerCase();
}

export async function searchTracks(term) {
  const cleaned = typeof term === 'string' ? term.trim() : '';
  if (cleaned.length < 2) {
    const error = new Error('Search term must contain at least 2 characters');
    error.status = 400;
    throw error;
  }

  const key = cacheKey(cleaned);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.requestedAt < CACHE_TTL_MS) {
    return { fromCache: true, ...cached.payload };
  }

  const baseUrl = process.env.ITUNES_API_BASE_URL || 'https://itunes.apple.com';
  const url = new URL('/search', baseUrl);
  url.searchParams.set('term', cleaned);
  url.searchParams.set('media', 'music');
  url.searchParams.set('entity', 'song');
  url.searchParams.set('limit', '10');

  let response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      const timeout = new Error('External music API timed out');
      timeout.status = 504;
      throw timeout;
    }
    const upstream = new Error('External music API is unavailable');
    upstream.status = 502;
    throw upstream;
  }

  if (!response.ok) {
    const upstream = new Error(
      response.status >= 500
        ? 'External music API returned an upstream server error'
        : 'External music API request failed',
    );
    upstream.status = response.status >= 500 ? 502 : 404;
    throw upstream;
  }

  let json;
  try {
    json = await response.json();
  } catch {
    const upstream = new Error('External music API returned invalid JSON');
    upstream.status = 502;
    throw upstream;
  }

  const results = Array.isArray(json.results) ? json.results : [];
  if (results.length === 0) {
    const notFound = new Error('No music found');
    notFound.status = 404;
    throw notFound;
  }

  const payload = {
    results: results.slice(0, 10).map((item) => ({
      trackName: item.trackName ?? '',
      artistName: item.artistName ?? '',
      albumName: item.collectionName ?? '',
      genre: item.primaryGenreName ?? '',
      durationMinutes: item.trackTimeMillis
        ? Math.round((item.trackTimeMillis / 60000) * 100) / 100
        : null,
      previewUrl: item.previewUrl ?? null,
      artworkUrl: item.artworkUrl100 ?? null,
    })),
  };
  cache.set(key, { requestedAt: Date.now(), payload });
  return { fromCache: false, ...payload };
}
