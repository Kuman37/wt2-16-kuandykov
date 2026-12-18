export function notFound(req, res) {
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
