export function errorHandler(err, req, res, _next) {
  const status = Number.isInteger(err.status) ? err.status : 500;

  if (status >= 500) {
    console.error(err.stack || err);
  }

  if (req.originalUrl.startsWith('/api/')) {
    const payload = {
      error: status === 404 ? 'NotFound' : err.name || 'InternalServerError',
      message: status >= 500 ? 'Internal server error' : err.message,
    };
    if (err.details) payload.details = err.details;
    if (err.errors) payload.errors = err.errors;
    return res.status(status).json(payload);
  }

  if (err.name === 'ValidationError' && req.method === 'POST') {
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

  if ((err.name === 'ConflictError' || err.status === 409) && req.method === 'POST') {
    const isEdit = /^\/tracks\/[^/]+$/.test(req.path);
    const trackId = isEdit ? req.params?.id : null;
    return res.status(409).render('tracks/form', {
      title: isEdit ? 'Edit Track' : 'New Track',
      mode: isEdit ? 'edit' : 'create',
      track: req.body ?? {},
      trackId,
      errors: err.field ? { [err.field]: err.message } : {},
      conflictMessage: err.message,
    });
  }

  return res.status(status).render('error', {
    title: `${status} — Error`,
    status,
    message: status >= 500 ? 'Something went wrong on our side.' : err.message,
    details: err.details ?? null,
  });
}
