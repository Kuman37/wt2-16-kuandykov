import { Router } from 'express';

const router = Router();

router.get('/', (_req, res) => {
  res.render('home', {
    title: 'Music Library & Playlists — Variant 16',
  });
});

router.get('/about', (_req, res) => {
  res.render('about', {
    title: 'About — Variant 16',
    author: 'Kuandykov Aliman Aitkalievich',
    studentId: '<YOUR_ID>',
    variant: 'Variant 16 — Music Library and Playlists',
    domain: 'Tracks catalog, BPM/delay calculator, and playlist workflow',
  });
});

export default router;
