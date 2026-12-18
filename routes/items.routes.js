import { Router } from 'express';
import {
  renderList,
  renderNewForm,
  createTrack,
  renderShow,
  renderEditForm,
  updateTrack,
  deleteTrack,
  trackSchema,
} from '../controllers/items.controller.js';
import { validate } from '../middlewares/validate.js';
import { loadItem } from '../middlewares/load-item.js';

const router = Router();

router.get('/', renderList);
router.get('/new', renderNewForm);
router.post('/', validate(trackSchema), createTrack);
router.get('/:id', loadItem, renderShow);
router.get('/:id/edit', loadItem, renderEditForm);
router.post('/:id', loadItem, validate(trackSchema), updateTrack);
router.post('/:id/delete', loadItem, deleteTrack);

export default router;
