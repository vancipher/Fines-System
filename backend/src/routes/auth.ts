import { Router } from 'express';
import { z } from 'zod';
import { findByUsername, toSafe, verifyPassword } from '../services/auth/userStore';
import { requireAuth, signToken } from '../middleware/auth';

const router = Router();

const LoginBody = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

router.post('/login', (req, res) => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'BAD_REQUEST' });
    return;
  }
  const user = findByUsername(parsed.data.username);
  if (!user || !verifyPassword(user, parsed.data.password)) {
    res.status(401).json({ error: 'INVALID_CREDENTIALS' });
    return;
  }
  const token = signToken({ sub: user.id, username: user.username, role: user.role });
  res.json({ token, user: toSafe(user) });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
