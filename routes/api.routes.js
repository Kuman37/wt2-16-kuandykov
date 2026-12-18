import { Router } from 'express';
import { apiList, apiShow } from '../controllers/items.controller.js';
import { apiCalculate } from '../controllers/calculator.controller.js';
import { loadItem } from '../middlewares/load-item.js';
import { getHistory, clearHistory } from '../models/calculation-history.repository.js';
import { validateLimit } from '../lib/validate.js';

const router = Router();

router.get('/tracks', apiList);
router.get('/tracks/:id', loadItem, apiShow);
router.get('/calculate', apiCalculate);
router.get('/history', async (req, res) => {
  const limitCheck = validateLimit(req.query.limit);
  if (!limitCheck.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      details: { limit: limitCheck.error },
    });
  }
  return res.json(await getHistory(limitCheck.value));
});
router.delete('/history', async (_req, res) => {
  await clearHistory();
  return res.sendStatus(204);
});

export default router;
