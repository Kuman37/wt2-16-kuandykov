export class FormValidationError extends Error {
  constructor(errors, values) {
    super('Validation failed');
    this.name = 'ValidationError';
    this.status = 400;
    this.errors = errors;
    this.values = values;
  }
}

export function validate(schema) {
  return (req, _res, next) => {
    const errors = {};
    const values = { ...(req.body ?? {}) };

    for (const [field, rules] of Object.entries(schema)) {
      const raw = values[field];
      const str = raw === undefined || raw === null ? '' : String(raw).trim();

      if (rules.required && str === '') {
        errors[field] = `${field} is required`;
        continue;
      }

      if (!rules.required && str === '') {
        values[field] = '';
        continue;
      }

      if (rules.type === 'string') {
        if (rules.min !== undefined && str.length < rules.min) {
          errors[field] = `${field} must be at least ${rules.min} characters`;
        } else if (rules.max !== undefined && str.length > rules.max) {
          errors[field] = `${field} must be at most ${rules.max} characters`;
        }
      } else if (rules.type === 'number' || rules.type === 'integer') {
        const num = Number(str);
        if (str === '' || !Number.isFinite(num)) {
          errors[field] = `${field} must be a valid number`;
        } else if (rules.type === 'integer' && !Number.isInteger(num)) {
          errors[field] = `${field} must be an integer`;
        } else if (rules.min !== undefined && num < rules.min) {
          errors[field] = `${field} must be at least ${rules.min}`;
        } else if (rules.max !== undefined && num > rules.max) {
          errors[field] = `${field} must be at most ${rules.max}`;
        }
      } else if (rules.type === 'date') {
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
        const dateIsValid =
          match !== null &&
          (() => {
            const [, year, month, day] = match;
            const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
            return (
              date.getUTCFullYear() === Number(year) &&
              date.getUTCMonth() === Number(month) - 1 &&
              date.getUTCDate() === Number(day)
            );
          })();
        if (!dateIsValid) {
          errors[field] = `${field} must be a valid date (YYYY-MM-DD)`;
        }
      } else if (rules.type === 'enum') {
        if (!Array.isArray(rules.values) || !rules.values.includes(str)) {
          errors[field] = `${field} must be one of: ${(rules.values ?? []).join(', ')}`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      return next(new FormValidationError(errors, values));
    }

    req.validatedBody = values;
    return next();
  };
}
