import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const UNIT_TO_MS = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
};

export const parseDurationToMs = (value, fallbackMs = 7 * 24 * 60 * 60 * 1000) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const match = String(value || '')
    .trim()
    .match(/^(\d+)([smhd])$/i);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  return amount * (UNIT_TO_MS[unit] || 1000);
};

export const hashToken = (token) =>
  crypto.createHash('sha256').update(token).digest('hex');

export const signAccessToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    env.JWT_SECRET,
    {
      expiresIn: env.JWT_ACCESS_EXPIRES_IN,
      issuer: 'farmez-api',
      audience: 'farmez-client',
    }
  );

export const signRefreshToken = (user) => {
  const jti = crypto.randomUUID();
  const expiresMs = parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN);
  const expiresAt = new Date(Date.now() + expiresMs);

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      jti,
      type: 'refresh',
    },
    env.JWT_REFRESH_SECRET,
    {
      expiresIn: env.JWT_REFRESH_EXPIRES_IN,
      issuer: 'farmez-api',
      audience: 'farmez-client',
    }
  );

  return { token, jti, tokenHash: hashToken(token), expiresAt };
};

export const verifyAccessToken = (token) =>
  jwt.verify(token, env.JWT_SECRET, {
    issuer: 'farmez-api',
    audience: 'farmez-client',
  });

export const verifyRefreshToken = (token) =>
  jwt.verify(token, env.JWT_REFRESH_SECRET, {
    issuer: 'farmez-api',
    audience: 'farmez-client',
  });
