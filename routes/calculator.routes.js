import { Router } from 'express';
import { renderCalculator } from '../controllers/calculator.controller.js';

const router = Router();

router.get('/', renderCalculator);
router.post('/', (req, res) => {
  req.query = {
    ...req.query,
    bpm: req.body?.bpm ?? req.query?.bpm,
    timeSignature: req.body?.timeSignature ?? req.query?.timeSignature,
    bars: req.body?.bars ?? req.query?.bars,
  };
  return renderCalculator(req, res);
});

export default router; 