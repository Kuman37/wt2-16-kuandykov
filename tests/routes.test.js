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
    assert.equal(body.items.length, 2);
    assert.equal(body.meta.limit, 2);
    assert.ok(body.meta.total >= body.items.length);
  });
});

test('calculator API validates required values', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/calculate?bpm=20&timeSignature=5/4&bars=0`);
    assert.equal(response.status, 400);

    const body = await response.json();
    assert.equal(body.error, 'ValidationError');
    assert.ok(body.errors.bpm);
    assert.ok(body.errors.timeSignature);
    assert.ok(body.errors.bars);
  });
});

test('calculator API returns a result for valid values', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/calculate?bpm=120&timeSignature=4/4&bars=4`);
    assert.equal(response.status, 200);

    const body = await response.json();
    assert.equal(body.input.bpm, 120);
    assert.equal(body.result.totalLengthSec, 8);
  });
});

test('unknown API routes return JSON 404', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/missing`);
    assert.equal(response.status, 404);
    assert.equal(response.headers.get('content-type')?.includes('application/json'), true);
  });
});

test('track form rejects an impossible release date', async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/tracks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        title: 'Test Track',
        artist: 'Test Artist',
        genre: 'jazz',
        bpm: '120',
        durationSec: '180',
        status: 'draft',
        releaseDate: '2025-02-30',
      }),
    });

    assert.equal(response.status, 400);
    const html = await response.text();
    assert.match(html, /valid date/i);
  });
});

