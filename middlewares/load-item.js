import { getTrackById } from '../services/items.service.js';

export async function loadItem(req, res, next) {
  const item = await getTrackById(req.params.id);
  if (!item) {
    const err = new Error('Track not found');
    err.name = 'NotFoundError';
    err.status = 404;
    return next(err);
  }
  req.item = item;
  res.locals.item = item;
  return next();
}
