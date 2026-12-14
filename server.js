const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const { calculateTempoAndDelay } = require('./lib/calculator');
const { validateCalculatorInput, validateLimit } = require('./lib/validate');
const { getHistory, appendHistory, clearHistory, CorruptedHistoryError } = require('./lib/storage');
const {
  escapeHtml,
  sendHtml,
  sendJson,
  readBody,
  parseQuery,
  PayloadTooLargeError,
} = require('./lib/http-utils');

const PORT = Number(process.env.PORT) || 3000;
const STUDENT_INFO = 'Aliman Kuandykov · Student ID: <251456>';

const ALLOWED_METHODS_BY_PATH = {
  '/': ['GET'],
  '/style.css': ['GET'],
  '/calculate': ['POST'],
  '/api/calculate': ['GET'],
  '/api/history': ['GET', 'DELETE'],
  '/about': ['GET'],
};

function renderFooter() {
  return `<footer><p>${escapeHtml(STUDENT_INFO)} · Variant 16 (Music Library and Playlists)</p></footer>`;
}

function renderFormPage({ values = { bpm: '120', timeSignature: '4/4', bars: '8' }, errors = {} } = {}) {
  const errorBlock = Object.keys(errors).length
    ? `<div class="alert error" role="alert">
         <strong>Validation errors:</strong>
         <ul>${Object.entries(errors)
           .map(([field, msg]) => `<li>${escapeHtml(field)}: ${escapeHtml(msg)}</li>`)
           .join('')}</ul>
       </div>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tempo &amp; Delay Calculator — Variant 16</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <nav class="nav"><a href="/">Calculator</a> · <a href="/about">About</a></nav>
    <h1>Tempo &amp; Delay Calculator</h1>
    <p class="subtitle">Variant 16: Music Library and Playlists</p>
    ${errorBlock}
    <form method="POST" action="/calculate" class="card">
      <div class="field">
        <label for="bpm">BPM (40–240)</label>
        <input id="bpm" name="bpm" type="number" min="40" max="240" step="any" required value="${escapeHtml(values.bpm)}" />
      </div>
      <div class="field">
        <label for="timeSignature">Time Signature</label>
        <select id="timeSignature" name="timeSignature" required>
          <option value="4/4" ${values.timeSignature === '4/4' ? 'selected' : ''}>4/4</option>
          <option value="3/4" ${values.timeSignature === '3/4' ? 'selected' : ''}>3/4</option>
          <option value="6/8" ${values.timeSignature === '6/8' ? 'selected' : ''}>6/8</option>
        </select>
      </div>
      <div class="field">
        <label for="bars">Bars (1–1000)</label>
        <input id="bars" name="bars" type="number" min="1" max="1000" step="1" required value="${escapeHtml(values.bars)}" />
      </div>
      <button type="submit">Calculate</button>
    </form>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderResultPage(record, recentItems) {
  const { input, result } = record;
  const recentHtml = recentItems.length
    ? `<ul class="history-list">${recentItems
        .map(
          (item) =>
            `<li><code>${escapeHtml(item.input.bpm)} BPM</code> · <code>${escapeHtml(
              item.input.timeSignature
            )}</code> · <code>${escapeHtml(item.input.bars)} bars</code> → <strong>${escapeHtml(
              item.result.totalLengthSec
            )} s</strong></li>`
        )
        .join('')}</ul>`
    : '<p>No saved calculations yet.</p>';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Calculation Result — Variant 16</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <nav class="nav"><a href="/">Calculate again</a> · <a href="/about">About</a></nav>
    <h1>Calculation Result</h1>
    <section class="card">
      <p><span class="badge badge-ok">Calculated</span> <strong>${escapeHtml(input.bpm)} BPM</strong> (${escapeHtml(
    input.timeSignature
  )}, ${escapeHtml(input.bars)} bars)</p>
      <ul>
        <li>ms per beat: <strong>${escapeHtml(result.msPerBeat)} ms</strong></li>
        <li>1/4 delay: <strong>${escapeHtml(result.delaysMs.quarter)} ms</strong></li>
        <li>1/8 delay: <strong>${escapeHtml(result.delaysMs.eighth)} ms</strong></li>
        <li>1/16 delay: <strong>${escapeHtml(result.delaysMs.sixteenth)} ms</strong></li>
        <li>Dotted 1/8 delay: <strong>${escapeHtml(result.delaysMs.dottedEighth)} ms</strong></li>
        <li>Bar length: <strong>${escapeHtml(result.barLengthSec)} s</strong></li>
        <li>Total length (${escapeHtml(input.bars)} bars): <strong>${escapeHtml(result.totalLengthSec)} s</strong></li>
      </ul>
    </section>
    <section class="card">
      <h2>Last 10 Calculations</h2>
      ${recentHtml}
    </section>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

function renderAboutPage() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>About — Variant 16</title>
  <link rel="stylesheet" href="/style.css" />
</head>
<body>
  <main class="container">
    <nav class="nav"><a href="/">Calculator</a></nav>
    <h1>About</h1>
    <div class="card">
      <p><strong>Author:</strong> ${escapeHtml(STUDENT_INFO)}</p>
      <p><strong>Variant:</strong> 16</p>
      <p><strong>Domain:</strong> Music Library and Playlists</p>
    </div>
    ${renderFooter()}
  </main>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const startedAt = process.hrtime.bigint();
  const urlObj = new URL(req.url || '/', 'http://localhost');
  const pathname = urlObj.pathname;
  const method = (req.method || 'GET').toUpperCase();

  res.on('finish', () => {
    const elapsedMs = (Number(process.hrtime.bigint() - startedAt) / 1e6).toFixed(1);
    console.log(`${new Date().toISOString()} ${method} ${pathname} ${res.statusCode} ${elapsedMs}ms`);
  });

  try {
    const allowed = ALLOWED_METHODS_BY_PATH[pathname];
    if (!allowed) {
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 404, { error: 'NotFound', message: 'Endpoint not found' });
      }
      return sendHtml(
        res,
        404,
        `<!doctype html><html><head><meta charset="utf-8"><title>404</title></head><body><h1>404 Not Found</h1>${renderFooter()}</body></html>`
      );
    }

    if (!allowed.includes(method)) {
      res.setHeader('Allow', allowed.join(', '));
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 405, { error: 'MethodNotAllowed', allow: allowed });
      }
      return sendHtml(
        res,
        405,
        `<!doctype html><html><head><meta charset="utf-8"><title>405</title></head><body><h1>405 Method Not Allowed</h1>${renderFooter()}</body></html>`
      );
    }

    if (pathname === '/' && method === 'GET') {
      const htmlPath = path.join(__dirname, 'public', 'index.html');
      try {
        const html = await fs.readFile(htmlPath, 'utf8');
        return sendHtml(res, 200, html);
      } catch {
        return sendHtml(res, 200, renderFormPage());
      }
    }

    if (pathname === '/style.css' && method === 'GET') {
      const cssPath = path.join(__dirname, 'public', 'style.css');
      const css = await fs.readFile(cssPath, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/css; charset=utf-8' });
      return res.end(css);
    }

    if (pathname === '/calculate' && method === 'POST') {
      const formData = await readBody(req);
      const checked = validateCalculatorInput(formData);
      if (!checked.ok) {
        return sendHtml(res, 400, renderFormPage({ values: checked.values, errors: checked.errors }));
      }
      const result = calculateTempoAndDelay(checked.values);
      const saved = await appendHistory({ input: checked.values, result });
      const recent = await getHistory(10);
      return sendHtml(res, 200, renderResultPage(saved, recent));
    }

    if (pathname === '/api/calculate' && method === 'GET') {
      const query = parseQuery(urlObj);
      const checked = validateCalculatorInput(query);
      if (!checked.ok) {
        return sendJson(res, 400, { error: 'ValidationError', details: checked.errors });
      }
      const result = calculateTempoAndDelay(checked.values);
      const saved = await appendHistory({ input: checked.values, result });
      return sendJson(res, 200, {
        input: saved.input,
        result: saved.result,
        calculatedAt: saved.createdAt,
      });
    }

    if (pathname === '/api/history' && method === 'GET') {
      const limitCheck = validateLimit(urlObj.searchParams.get('limit'));
      if (!limitCheck.ok) {
        return sendJson(res, 400, { error: 'ValidationError', details: { limit: limitCheck.error } });
      }
      const items = await getHistory(limitCheck.value);
      return sendJson(res, 200, items);
    }

    if (pathname === '/api/history' && method === 'DELETE') {
      await clearHistory();
      res.writeHead(204);
      return res.end();
    }

    if (pathname === '/about' && method === 'GET') {
      return sendHtml(res, 200, renderAboutPage());
    }
  } catch (err) {
    if (err instanceof PayloadTooLargeError || err.statusCode === 413) {
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 413, { error: 'PayloadTooLarge', message: 'Request body exceeds 10 KB' });
      }
      return sendHtml(
        res,
        413,
        `<!doctype html><html><head><meta charset="utf-8"><title>413</title></head><body><h1>413 Payload Too Large</h1>${renderFooter()}</body></html>`
      );
    }

    if (err instanceof CorruptedHistoryError) {
      console.error('History storage error:', err.message);
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 500, { error: 'InternalServerError', message: 'Failed to read or write history' });
      }
      return sendHtml(
        res,
        500,
        `<!doctype html><html><head><meta charset="utf-8"><title>500</title></head><body><h1>500 Internal Server Error</h1>${renderFooter()}</body></html>`
      );
    }

    console.error('Unhandled server error:', err);
    if (!res.headersSent) {
      if (pathname.startsWith('/api/')) {
        return sendJson(res, 500, { error: 'InternalServerError', message: 'Unexpected server error' });
      }
      return sendHtml(
        res,
        500,
        `<!doctype html><html><head><meta charset="utf-8"><title>500</title></head><body><h1>500 Internal Server Error</h1>${renderFooter()}</body></html>`
      );
    }
  }
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});