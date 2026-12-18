import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculateTempoAndDelay } = require('../lib/calculator.cjs');
const { validateCalculatorInput } = require('../lib/validate.cjs');

export function renderCalculator(req, res) {
  const hasQuery =
    req.query.bpm !== undefined ||
    req.query.timeSignature !== undefined ||
    req.query.bars !== undefined;

  if (!hasQuery) {
    return res.render('calculator', {
      title: 'Tempo & Delay Calculator',
      values: { bpm: '120', timeSignature: '4/4', bars: '4' },
      errors: {},
      result: null,
    });
  }

  const check = validateCalculatorInput({
    bpm: req.query.bpm ?? '',
    timeSignature: req.query.timeSignature ?? '',
    bars: req.query.bars ?? '',
  });

  if (!check.ok) {
    return res.status(400).render('calculator', {
      title: 'Tempo & Delay Calculator',
      values: check.values,
      errors: check.errors,
      result: null,
    });
  }

  const result = calculateTempoAndDelay(check.data);
  return res.render('calculator', {
    title: 'Tempo & Delay Calculator',
    values: check.values,
    errors: {},
    result,
  });
}

export function apiCalculate(req, res) {
  const check = validateCalculatorInput({
    bpm: req.query.bpm ?? '',
    timeSignature: req.query.timeSignature ?? '',
    bars: req.query.bars ?? '',
  });

  if (!check.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      errors: check.errors,
    });
  }

  const result = calculateTempoAndDelay(check.data);
  return res.json({
    input: check.data,
    result,
  });
}
