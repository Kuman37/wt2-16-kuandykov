import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pagesRoutes from './routes/pages.routes.js';
import itemsRoutes from './routes/items.routes.js';
import calculatorRoutes from './routes/calculator.routes.js';
import apiRoutes from './routes/api.routes.js';
import legacyCalculatorRoutes from './routes/legacy-calculator.routes.js';
import { logger } from './middlewares/logger.js';
import { notFound } from './middlewares/not-found.js';
import { errorHandler } from './middlewares/error-handler.js';

const app = express();
const projectRoot = path.dirname(fileURLToPath(import.meta.url));

app.set('view engine', 'ejs');
app.set('views', path.join(projectRoot, 'views'));

// 1. Parsers and static files
app.use(express.urlencoded({ extended: false, limit: '10kb' }));
app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(projectRoot, 'public')));

// 2. Logger
app.use(logger);

// 3. Routes
app.use('/', pagesRoutes);
app.use('/tracks', itemsRoutes);
app.use('/calculator', calculatorRoutes);
app.use('/api', apiRoutes);
app.use('/', legacyCalculatorRoutes);

// 4. Not found (404)
app.use(notFound);

// 5. Error handler (4 params)
app.use(errorHandler);

export default app;
