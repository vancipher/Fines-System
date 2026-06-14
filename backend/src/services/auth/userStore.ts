import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import { config } from '../../config';
import type { Role, SafeUser, User } from '../../types';

let cache: User[] | null = null;

function load(): User[] {
  if (cache) return cache;
  if (!fs.existsSync(config.usersFile)) {
    cache = [];
    return cache;
  }
  try {
    const raw = fs.readFileSync(config.usersFile, 'utf8');
    const parsed = JSON.parse(raw) as User[];
    cache = Array.isArray(parsed) ? parsed : [];
  } catch {
    cache = [];
  }
  return cache;
}

function persist(): void {
  fs.mkdirSync(path.dirname(config.usersFile), { recursive: true });
  fs.writeFileSync(config.usersFile, JSON.stringify(cache ?? [], null, 2), 'utf8');
}

export function toSafe(u: User): SafeUser {
  const { passwordHash: _omit, ...rest } = u;
  return rest;
}

export function listUsers(): SafeUser[] {
  return load().map(toSafe);
}

export function findByUsername(username: string): User | undefined {
  return load().find((u) => u.username.toLowerCase() === username.toLowerCase());
}

export function findById(id: string): User | undefined {
  return load().find((u) => u.id === id);
}

export interface CreateUserInput {
  username: string;
  password: string;
  role: Role;
  fullNameAr?: string;
  fullNameEn?: string;
}

export function createUser(input: CreateUserInput): SafeUser {
  const users = load();
  if (findByUsername(input.username)) {
    throw new Error('USERNAME_TAKEN');
  }
  if (!input.password || input.password.length < 6) {
    throw new Error('WEAK_PASSWORD');
  }
  const user: User = {
    id: uuid(),
    username: input.username.trim(),
    passwordHash: bcrypt.hashSync(input.password, 10),
    role: input.role,
    fullNameAr: input.fullNameAr,
    fullNameEn: input.fullNameEn,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  persist();
  return toSafe(user);
}

export function updateUser(
  id: string,
  patch: Partial<Pick<User, 'fullNameAr' | 'fullNameEn' | 'role'>> & { password?: string },
): SafeUser {
  const users = load();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error('NOT_FOUND');
  const current = users[idx];
  const next: User = {
    ...current,
    fullNameAr: patch.fullNameAr ?? current.fullNameAr,
    fullNameEn: patch.fullNameEn ?? current.fullNameEn,
    role: patch.role ?? current.role,
    passwordHash:
      patch.password && patch.password.length >= 6
        ? bcrypt.hashSync(patch.password, 10)
        : current.passwordHash,
  };
  users[idx] = next;
  persist();
  return toSafe(next);
}

export function deleteUser(id: string): void {
  const users = load();
  const idx = users.findIndex((u) => u.id === id);
  if (idx === -1) throw new Error('NOT_FOUND');
  users.splice(idx, 1);
  persist();
}

export function verifyPassword(user: User, password: string): boolean {
  return bcrypt.compareSync(password, user.passwordHash);
}

/** Seeds a default admin account on first run, using env-provided credentials. */
export function seedDefaultAdmin(): void {
  const users = load();
  if (users.length > 0) return;
  createUser({
    username: config.adminUsername,
    password: config.adminPassword,
    role: 'admin',
    fullNameAr: 'المدير',
    fullNameEn: 'Administrator',
  });
  // eslint-disable-next-line no-console
  console.log(`\n[seed] Default admin created — username: "${config.adminUsername}". Set ADMIN_PASSWORD in .env.\n`);
}
