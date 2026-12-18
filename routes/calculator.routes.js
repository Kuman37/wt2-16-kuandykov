import { Router } from 'express';
import { renderCalculator } from '../controllers/calculator.controller.js';

const router = Router();

router.get('/', renderCalculator);

export default router; 