import { calculateTempoAndDelay } from '../lib/calculator.js';
import { validateCalculatorInput } from '../lib/validate.js';
import { appendHistory, getHistory } from '../models/calculation-history.repository.js';

export async function renderCalculator(req, res) {
  const source = req.method === 'POST' ? req.body : req.query;
  const hasQuery =
    source.bpm !== undefined ||
    source.timeSignature !== undefined ||
    source.bars !== undefined;

  if (!hasQuery) {
    return res.render('calculator', {
      title: 'Tempo & Delay Calculator',
      values: { bpm: '120', timeSignature: '4/4', bars: '4' },
      errors: {},
      result: null,
      history: [],
    });
  }

  const input = {
    bpm: source.bpm ?? '',
    timeSignature: source.timeSignature ?? '',
    bars: source.bars ?? '',
  };

  const check = validateCalculatorInput(input);
  const values = check?.values ?? input;

  if (!check?.ok) {
    return res.status(400).render('calculator', {
      title: 'Tempo & Delay Calculator',
      values,
      errors: check?.errors ?? {},
      result: null,
      history: [],
    });
  }

  const payload = check.values;
  const result = calculateTempoAndDelay(payload);
  const saved = await appendHistory({ input: payload, result });
  return res.render('calculator', {
    title: 'Tempo & Delay Calculator',
    values,
    errors: {},
    result,
    history: await getHistory(10),
    calculatedAt: saved.createdAt,
  });
}

export async function apiCalculate(req, res) {
  const input = {
    bpm: req.query.bpm ?? '',
    timeSignature: req.query.timeSignature ?? '',
    bars: req.query.bars ?? '',
  };

  const check = validateCalculatorInput(input);

  if (!check?.ok) {
    return res.status(400).json({
      error: 'ValidationError',
      details: check?.errors ?? {},
    });
  }

  const payload = check.values;
  const result = calculateTempoAndDelay(payload);
  const saved = await appendHistory({ input: payload, result });
  return res.json({
    input: saved.input,
    result: saved.result,
    calculatedAt: saved.createdAt,
  });
}
