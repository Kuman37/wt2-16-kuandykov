import express from 'express';
import path from 'node:path';
import { createRequire } from 'node:module';
import pagesRoutes from './routes/pages.routes.js';
import itemsRoutes from './routes/items.routes.js';
import calculatorRoutes from './routes/calculator.routes.js';
import apiRoutes from './routes/api.routes.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';

const require = createRequire(import.meta.url);
const { calculateTempoAndDelay } = require('./lib/calculator.cjs');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.resolve('views'));

// 1. Parsers and static files
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.resolve('public')));

// 2. Logger
app.use(logger);

// 3. Routes
app.use('/', pagesRoutes);
app.use('/tracks', itemsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);

// Legacy A1 form compatibility (same A2 EJS layout)
app.post('/calculate', (req, res) => {
  const rawBpm = String(req.body?.bpm ?? '').trim();
  const rawBars = String(req.body?.bars ?? '').trim();
  const timeSignature = String(req.body?.timeSignature ?? '').trim();

  const bpm = Number(rawBpm);
  const bars = Number(rawBars);
  const errors = {};

  if (!rawBpm || !Number.isFinite(bpm) || bpm < 40 || bpm > 240) {
    errors.bpm = 'BPM must be between 40 and 240.';
  }
  if (!['4/4', '3/4', '6/8'].includes(timeSignature)) {
    errors.timeSignature = 'Select a valid time signature.';
  }
  if (!rawBars || !Number.isInteger(bars) || bars < 1 || bars > 1000) {
    errors.bars = 'Bars must be an integer between 1 and 1000.';
  }

  const values = {
    bpm: rawBpm || '120',
    timeSignature: ['4/4', '3/4', '6/8'].includes(timeSignature) ? timeSignature : '4/4',
    bars: rawBars || '8',
  };

  if (Object.keys(errors).length > 0) {
    return res.status(400).render('calculator', {
      title: 'Tempo & Delay Calculator',
      values,
      errors,
      result: null,
    });
  }

  const result = calculateTempoAndDelay({ bpm, timeSignature, bars });
  return res.render('calculator', {
    title: 'Tempo & Delay Calculator',
    values,
    errors: {},
    result,
  });
});

// 4. Not found (404)
app.use(notFound);

// 5. Error handler (4 params)
app.use(errorHandler);

export default app;
