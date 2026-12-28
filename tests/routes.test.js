import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../app.js';

async function withServer(run) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const address = server.address();

  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
}

test('tracks API returns catalog and pagination', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/tracks?limit=2&page=1`);
    assert.equal(response.status, 200);

    const body = await response.json();
    assert.equal(Array.isArray(body.data), true);
    assert.equal(body.data.length, 2);
    assert.equal(body.meta.limit, 2);
  });
});

test('tracks API searches and filters on Variant 16 fields', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(
      `${baseUrl}/api/tracks?q=synthwave&genre=electronic&sort=title&order=asc`,
    );
    assert.equal(response.status, 200);

    const tracksBody = await response.json();
    const tracks = tracksBody.data;
    assert.equal(tracks.length, 1);
    assert.equal(tracks[0].artist, 'Synthwave Collective');
  });
});

test('calculator API validates required values', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/calculate?bpm=20&timeSignature=5/4&bars=0`);
    assert.equal(response.status, 400);

    const body = await response.json();
    assert.equal(body.error, 'ValidationError');
    assert.ok(body.details.bpm);
    assert.ok(body.details.timeSignature);
    assert.ok(body.details.bars);
  });
});

test('calculator API returns a result for valid values', async () => {
  await withServer(async (baseUrl) => {
    try {
      const response = await fetch(`${baseUrl}/api/calculate?bpm=120&timeSignature=4/4&bars=4`);
      assert.equal(response.status, 200);

      const body = await response.json();
      assert.equal(body.input.bpm, 120);
      assert.equal(body.result.totalLengthSec, 8);
      assert.ok(body.calculatedAt);

      const historyResponse = await fetch(`${baseUrl}/api/history?limit=1`);
      const history = await historyResponse.json();
      assert.equal(historyResponse.status, 200);
      assert.equal(history.length, 1);
      assert.equal(history[0].result.totalLengthSec, 8);
    } finally {
      await fetch(`${baseUrl}/api/history`, { method: 'DELETE' });
    }
  });
});

test('calculator legacy form route saves the result and renders recent history', async () => {
  await withServer(async (baseUrl) => {
    try {
      const response = await fetch(`${baseUrl}/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ bpm: '100', timeSignature: '3/4', bars: '2' }),
      });

      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /Last 10 calculations/);
      assert.match(html, /3\.6 s/);
    } finally {
      await fetch(`${baseUrl}/api/history`, { method: 'DELETE' });
    }
  });
});

test('history rejects an invalid limit and DELETE clears records', async () => {
  await withServer(async (baseUrl) => {
    const invalidResponse = await fetch(`${baseUrl}/api/history?limit=101`);
    assert.equal(invalidResponse.status, 400);

    const clearResponse = await fetch(`${baseUrl}/api/history`, { method: 'DELETE' });
    assert.equal(clearResponse.status, 204);
    assert.equal(await clearResponse.text(), '');
  });
});

test('unknown API routes return JSON 404', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/missing`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('content-type')?.includes('application/json'), true);
  });
});

test('known API paths reject unsupported methods with 405 and Allow', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/calculate`, { method: 'POST' });
    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET');
  });
});

test('calculator rejects bodies larger than 10 KB', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/calculate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `bpm=120&timeSignature=4%2F4&bars=4&extra=${'x'.repeat(11 * 1024)}`,
    });
    assert.equal(response.status, 413);
  });
});

test('track form enforces the variant duration range', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/tracks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        title: 'Test Track',
        artist: 'Test Artist',
        album: 'Test Album',
        genre: 'jazz',
        bpm: '120',
        durationSec: '3601',
        releaseYear: '2025',
      }),
    });

    assert.equal(response.status, 400);
    const html = await response.text();
    assert.match(html, /at most 3600/i);
    assert.match(html, /value="Test Track"/);
    assert.match(html, /value="3601"/);
  });
});

test('track API rejects invalid sort fields', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/tracks?sort=__proto__`);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.details.sort, 'Invalid sort field');
  });
});

test('track API rejects duplicate enum filters instead of ignoring them', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/tracks?genre=rock&genre=jazz`);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.equal(body.details.genre, 'Invalid genre filter');
  });
});

test('missing track IDs return the documented JSON 404 shape', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/tracks/11111111-1111-4111-8111-000000000000`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), {
      error: 'NotFound',
      message: 'Track not found',
    });
  });
});

test('duplicate title, artist, and album returns 409 Conflict', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/tracks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        title: 'Midnight Drive',
        artist: 'Synthwave Collective',
        album: 'Neon Roads',
        genre: 'electronic',
        bpm: '120',
        durationSec: '215',
        releaseYear: '2024',
      }),
    });

    assert.equal(response.status, 409);
    assert.match(await response.text(), /already exists|this value already exists/i);
  });
});

test('created track escapes user content in EJS and accepts optional BPM', async () => {
  await withServer(async (baseUrl) => {
    let trackUrl;
    try {
      const createResponse = await fetch(`${baseUrl}/tracks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          title: '<script>alert(1)</script>',
          artist: 'XSS Test Artist',
          album: 'XSS Test Album',
          genre: 'jazz',
          bpm: '   ',
          durationSec: '180',
          releaseYear: '2020',
        }),
        redirect: 'manual',
      });
      assert.equal(createResponse.status, 303);
      trackUrl = new URL(createResponse.headers.get('location'), baseUrl);

      const detailResponse = await fetch(trackUrl);
      const html = await detailResponse.text();
      assert.equal(detailResponse.status, 200);
      assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
      assert.doesNotMatch(html, /<script>alert\(1\)<\/script>/);

      const apiResponse = await fetch(`${baseUrl}/api/tracks`);
      const tracksBody = await apiResponse.json();
      const tracks = tracksBody.data;
      const created = tracks.find((track) => track.title === '<script>alert(1)</script>');
      assert.equal(created.bpm, null);
      assert.equal(created.album, 'XSS Test Album');
    } finally {
      if (trackUrl) {
        const trackId = trackUrl.pathname.split('/').at(-1);
        await fetch(`${baseUrl}/tracks/${trackId}/delete`, { method: 'POST' });
      }
    }
  });
});
