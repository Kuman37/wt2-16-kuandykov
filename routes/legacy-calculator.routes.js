import { Router } from 'express';
import { renderCalculator } from '../controllers/calculator.controller.js';

const router = Router();

router.post('/calculate', renderCalculator);

export default router;
