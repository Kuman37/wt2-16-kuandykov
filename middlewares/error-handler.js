export function errorHandler(err, req, res, _next) {
  let status = Number.isInteger(err.status) ? err.status : 500;
  let name = err.name || 'InternalServerError';
  let message = err.message;

  if (err.code === '23505') {
    status = 409;
    name = 'ConflictError';
    message = 'A record with this value already exists';
  } else if (err.code === '23503') {
    status = req.method === 'DELETE' ? 409 : 400;
    name = 'ForeignKeyViolation';
    message = status === 409
      ? 'The record is referenced by other records'
      : 'A referenced record does not exist';
  } else if (err.code === '23514') {
    status = 400;
    name = 'ValidationError';
    message = 'The value does not satisfy a database constraint';
  } else if (err.code === '22P02') {
    status = 400;
    name = 'ValidationError';
    message = 'Invalid ID format';
  }

  if (err.code) {
    console.error(err.stack || err);
  } else if (status >= 500) {
    console.error(err.stack || err);
  }

  if (req.originalUrl.startsWith('/api/')) {
    const payload = {
      error: status === 404 ? 'NotFound' : name,
      message: status >= 500 ? 'Internal server error' : message,
    };
    if (err.details) payload.details = err.details;
    if (err.errors) payload.errors = err.errors;
    return res.status(status).json(payload);
  }

  if (name === 'ValidationError' && !err.code && req.method === 'POST') {
    const isEdit = /^\/tracks\/[^/]+$/.test(req.path);
    const trackId = isEdit ? req.params?.id : null;
    return res.status(400).render('tracks/form', {
      title: isEdit ? 'Edit Track' : 'New Track',
      mode: isEdit ? 'edit' : 'create',
      track: req.body ?? {},
      trackId,
      errors: err.errors ?? {},
      conflictMessage: null,
    });
  }

  if ((name === 'ConflictError' || status === 409) && req.method === 'POST') {
    const isEdit = /^\/tracks\/[^/]+$/.test(req.path);
    const trackId = isEdit ? req.params?.id : null;
    return res.status(409).render('tracks/form', {
      title: isEdit ? 'Edit Track' : 'New Track',
      mode: isEdit ? 'edit' : 'create',
      track: req.body ?? {},
      trackId,
      errors: err.field ? { [err.field]: message } : {},
      conflictMessage: message,
    });
  }

  return res.status(status).render('error', {
    title: `${status} — Error`,
    status,
    message: status >= 500 ? 'Something went wrong on our side.' : message,
    details: err.details ?? null,
  });
}
