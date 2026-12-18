import { Router } from 'express';
import { apiList, apiShow } from '../controllers/items.controller.js';
import { apiCalculate } from '../controllers/calculator.controller.js';
import { loadItem } from '../middlewares/load-item.js';

const router = Router();

router.get('/tracks', apiList);
router.get('/tracks/:id', loadItem, apiShow);
router.get('/calculate', apiCalculate);

export default router;
