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
const { validateCalculatorInput } = require('./lib/validate.cjs');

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

// Legacy A1 form compatibility
app.post('/calculate', (req, res) => {
  const input = {
    bpm: req.body?.bpm ?? '',
    timeSignature: req.body?.timeSignature ?? '',
    bars: req.body?.bars ?? '',
  };
  const check = validateCalculatorInput(input);

  if (!check.ok) {
    return res.status(400).render('calculator', {
      title: 'Tempo & Delay Calculator',
      values: check.values ?? input,
      errors: check.errors ?? {},
      result: null,
    });
  }

  const values = check.values ?? input;
  const payload = check.data ?? {
    bpm: Number(values.bpm),
    timeSignature: values.timeSignature,
    bars: Number(values.bars),
  };

  const result = calculateTempoAndDelay(payload);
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
