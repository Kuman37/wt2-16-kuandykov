import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { calculateTempoAndDelay } = require('../lib/calculator.cjs');
const { validateCalculatorInput } = require('../lib/validate.cjs');

function normalizePayload(check, fallbackValues) {
  const candidate = check?.data ?? check?.value;
  if (candidate && typeof candidate === 'object') {
    return candidate;
  }
  const src = check?.values ?? fallbackValues;
  return {
    bpm: Number(src.bpm),
    timeSignature: src.timeSignature,
    bars: Number(src.bars),
  };
}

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

  const input = {
    bpm: req.query.bpm ?? '',
    timeSignature: req.query.timeSignature ?? '',
    bars: req.query.bars ?? '',
  };

  const check = validateCalculatorInput(input);
  const values = check?.values ?? input;

  if (!check?.ok) {
    return res.status(400).render('calculator', {
      title: 'Tempo & Delay Calculator',
      values,
      errors: check?.errors ?? {},
      result: null,
    });
  }

  const payload = normalizePayload(check, input);
  const result = calculateTempoAndDelay(payload);
  return res.render('calculator', {
    title: 'Tempo & Delay Calculator',
    values,
    errors: {},
    result,
  });
}

export function apiCalculate(req, res) {
  const input = {
    bpm: req.query.bpm ?? '',
    timeSignature: req.query.timeSignature ?? '',
    bars: req.query.bars ?? '',
  };

  const check = validateCalculatorInput(input);

  if (!check?.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      errors: check?.errors ?? {},
    });
  }

  const payload = normalizePayload(check, input);
  const result = calculateTempoAndDelay(payload);
  return res.json({
    input: payload,
    result,
  });
}
