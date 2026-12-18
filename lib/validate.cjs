const ALLOWED_SIGNATURES = new Set(['4/4', '3/4', '6/8']);

function parseStrictNumber(raw) {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : NaN;
  }
  if (typeof raw !== 'string') return NaN;
  const trimmed = raw.trim();
  if (trimmed === '') return NaN;
  const num = Number(trimmed);
  return Number.isFinite(num) ? num : NaN;
}

function validateCalculatorInput(rawInput = {}) {
  const errors = {};
  const values = {
    bpm: rawInput.bpm !== undefined ? String(rawInput.bpm) : '',
    timeSignature: rawInput.timeSignature !== undefined ? String(rawInput.timeSignature) : '4/4',
    bars: rawInput.bars !== undefined ? String(rawInput.bars) : '',
  };

  const bpm = parseStrictNumber(values.bpm);
  if (Number.isNaN(bpm)) {
    errors.bpm = 'BPM must be a valid number';
  } else if (bpm < 40 || bpm > 240) {
    errors.bpm = 'BPM must be between 40 and 240';
  }

  if (!ALLOWED_SIGNATURES.has(values.timeSignature)) {
    errors.timeSignature = 'Time signature must be one of: 4/4, 3/4, 6/8';
  }

  const bars = parseStrictNumber(values.bars);
  if (!Number.isInteger(bars) || bars < 1 || bars > 1000) {
    errors.bars = 'Bars must be an integer between 1 and 1000';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, values, errors };
  }

  return {
    ok: true,
    values: { bpm, timeSignature: values.timeSignature, bars },
    errors: {},
  };
}

function validateLimit(rawLimit) {
  if (rawLimit === undefined || rawLimit === null || String(rawLimit).trim() === '') {
    return { ok: true, value: 20 };
  }
  const num = parseStrictNumber(String(rawLimit));
  if (!Number.isInteger(num) || num < 1 || num > 100) {
    return { ok: false, error: 'Limit must be an integer between 1 and 100' };
  }
  return { ok: true, value: num };
}

module.exports = { validateCalculatorInput, validateLimit };