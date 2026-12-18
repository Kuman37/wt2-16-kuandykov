const KNOWN_PATHS = new Map([
  ['/', ['GET']],
  ['/style.css', ['GET']],
  ['/calculate', ['POST']],
  ['/api/calculate', ['GET']],
  ['/api/history', ['GET', 'DELETE']],
  ['/about', ['GET']],
]);

export function notFound(req, res) {
  const allowedMethods = KNOWN_PATHS.get(req.path);

  if (allowedMethods && !allowedMethods.includes(req.method)) {
    res.set('Allow', allowedMethods.join(', '));
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(405).json({
        error: 'MethodNotAllowed',
        message: `Method ${req.method} is not allowed for ${req.path}`,
      });
    }
    return res.status(405).render('error', {
      title: '405 — Method Not Allowed',
      status: 405,
      message: `Method ${req.method} is not allowed for this page.`,
      details: null,
    });
  }

  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({
      error: 'NotFound',
      message: `Route ${req.method} ${req.originalUrl} not found`,
    });
  }
  return res.status(404).render('error', {
    title: '404 — Not Found',
    status: 404,
    message: 'Page not found.',
    details: null,
  });
}
