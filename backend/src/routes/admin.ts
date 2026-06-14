import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth';
import { createUser, deleteUser, listUsers, updateUser } from '../services/auth/userStore';

const router = Router();

router.get('/users', requireAuth, requireRole('admin'), (_req, res) => {
  res.json({ users: listUsers() });
});

const CreateBody = z.object({
  username: z.string().min(3).max(40),
  password: z.string().min(6).max(128),
  role: z.enum(['admin', 'operator', 'viewer']),
  fullNameAr: z.string().max(120).optional(),
  fullNameEn: z.string().max(120).optional(),
});

router.post('/users', requireAuth, requireRole('admin'), (req, res) => {
  const parsed = CreateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'BAD_REQUEST', details: parsed.error.issues });
    return;
  }
  try {
    const user = createUser(parsed.data);
    res.status(201).json({ user });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNKNOWN';
    res.status(400).json({ error: msg });
  }
});

const UpdateBody = z.object({
  role: z.enum(['admin', 'operator', 'viewer']).optional(),
  password: z.string().min(6).max(128).optional(),
  fullNameAr: z.string().max(120).optional(),
  fullNameEn: z.string().max(120).optional(),
});

router.patch('/users/:id', requireAuth, requireRole('admin'), (req, res) => {
  const parsed = UpdateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'BAD_REQUEST', details: parsed.error.issues });
    return;
  }
  try {
    const user = updateUser(req.params.id, parsed.data);
    res.json({ user });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNKNOWN';
    res.status(msg === 'NOT_FOUND' ? 404 : 400).json({ error: msg });
  }
});

router.delete('/users/:id', requireAuth, requireRole('admin'), (req, res) => {
  if (req.user?.id === req.params.id) {
    res.status(400).json({ error: 'CANNOT_DELETE_SELF' });
    return;
  }
  try {
    deleteUser(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'UNKNOWN';
    res.status(msg === 'NOT_FOUND' ? 404 : 400).json({ error: msg });
  }
});

export default router;
