import { ERROR_CODES, REFRESH_COOKIE_NAME } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { MAX_REFRESH_SESSIONS, User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearRefreshTokenCookie, setRefreshTokenCookie } from '../utils/cookies.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/tokens.js';

const getUserAgent = (req) => String(req.headers['user-agent'] || '').slice(0, 256);

const pruneAndAppendSession = (sessions, newSession) => {
  const now = new Date();
  const active = (sessions || []).filter((s) => s.expiresAt > now);
  active.push(newSession);
  return active.slice(-MAX_REFRESH_SESSIONS);
};

const issueTokens = async (user, req, res) => {
  const accessToken = signAccessToken(user);
  const { token: refreshToken, tokenHash, expiresAt } = signRefreshToken(user);

  const nextSessions = pruneAndAppendSession(user.refreshSessions, {
    tokenHash,
    expiresAt,
    userAgent: getUserAgent(req),
  });

  await User.updateOne({ _id: user._id }, { $set: { refreshSessions: nextSessions } });
  setRefreshTokenCookie(res, refreshToken);

  return accessToken;
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role, location, landSizeAcres, preferredLanguage } =
    req.body;

  const existing = await User.findOne({ $or: [{ email }, { phone }] }).select('email phone');
  if (existing) {
    if (existing.email === email) {
      throw new ApiError(
        409,
        'An account with this email already exists',
        ERROR_CODES.EMAIL_ALREADY_EXISTS
      );
    }
    throw new ApiError(
      409,
      'An account with this phone number already exists',
      ERROR_CODES.PHONE_ALREADY_EXISTS
    );
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role,
    location,
    landSizeAcres: role === 'farmer' ? landSizeAcres : landSizeAcres || 0,
    preferredLanguage,
  });

  const accessToken = await issueTokens(user, req, res);

  res.status(201).json({
    success: true,
    data: {
      user: user.toJSON(),
      accessToken,
    },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password +refreshSessions');
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password', ERROR_CODES.INVALID_CREDENTIALS);
  }

  const accessToken = await issueTokens(user, req, res);

  res.status(200).json({
    success: true,
    data: {
      user: user.toJSON(),
      accessToken,
    },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (!incomingToken) {
    throw new ApiError(401, 'Refresh token missing', ERROR_CODES.REFRESH_TOKEN_MISSING);
  }

  let payload;
  try {
    payload = verifyRefreshToken(incomingToken);
  } catch {
    clearRefreshTokenCookie(res);
    throw new ApiError(
      401,
      'Refresh token is invalid or expired',
      ERROR_CODES.REFRESH_TOKEN_INVALID
    );
  }

  if (payload?.type !== 'refresh' || !payload?.sub) {
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Invalid refresh token payload', ERROR_CODES.REFRESH_TOKEN_INVALID);
  }

  const incomingHash = hashToken(incomingToken);
  const user = await User.findById(payload.sub).select('+refreshSessions');

  if (!user || !user.isActive) {
    clearRefreshTokenCookie(res);
    throw new ApiError(401, 'Account is unavailable or deactivated', ERROR_CODES.UNAUTHORIZED);
  }

  const now = new Date();
  const validSessions = (user.refreshSessions || []).filter((s) => s.expiresAt > now);
  const matchingIndex = validSessions.findIndex((s) => s.tokenHash === incomingHash);

  if (matchingIndex === -1) {
    // Possible token reuse attack: revoke all active sessions for safety.
    await User.updateOne({ _id: user._id }, { $set: { refreshSessions: [] } });
    clearRefreshTokenCookie(res);
    throw new ApiError(
      401,
      'Refresh token has been revoked. Please sign in again.',
      ERROR_CODES.REFRESH_TOKEN_REUSED
    );
  }

  // Rotate: remove consumed token, issue new refresh + access tokens.
  validSessions.splice(matchingIndex, 1);
  const accessToken = signAccessToken(user);
  const { token: newRefreshToken, tokenHash, expiresAt } = signRefreshToken(user);
  const nextSessions = pruneAndAppendSession(validSessions, {
    tokenHash,
    expiresAt,
    userAgent: getUserAgent(req),
  });

  await User.updateOne({ _id: user._id }, { $set: { refreshSessions: nextSessions } });
  setRefreshTokenCookie(res, newRefreshToken);

  res.status(200).json({
    success: true,
    data: {
      user: user.toJSON(),
      accessToken,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (incomingToken) {
    const incomingHash = hashToken(incomingToken);
    await User.updateOne(
      { 'refreshSessions.tokenHash': incomingHash },
      { $pull: { refreshSessions: { tokenHash: incomingHash } } }
    );
  }

  clearRefreshTokenCookie(res);

  res.status(200).json({
    success: true,
    data: {
      message: 'Signed out successfully',
    },
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
});
