import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pagesRoutes from './routes/pages.routes.js';
import itemsRoutes from './routes/items.routes.js';
import calculatorRoutes from './routes/calculator.routes.js';
import apiRoutes from './routes/api.routes.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';
import { renderCalculator } from './controllers/calculator.controller.js';

const app = express();
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

app.set('view engine', 'ejs');
app.set('views', path.join(projectRoot, 'views'));

// 1. Parsers and static files
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(projectRoot, 'public')));

// 2. Logger
app.use(logger);

// 3. Routes
app.use('/', pagesRoutes);
app.use('/tracks', itemsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);

// Legacy A1 form compatibility.
app.post('/calculate', (req, res) => {
  req.query = {
    bpm: req.body?.bpm,
    timeSignature: req.body?.timeSignature,
    bars: req.body?.bars,
  };
  return renderCalculator(req, res);
});

// 4. Not found (404)
app.use(notFound);

// 5. Error handler (4 params)
app.use(errorHandler);

export default app;
