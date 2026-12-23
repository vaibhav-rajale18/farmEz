import { ERROR_CODES } from '../constants/errorCodes.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { ApiError } from './errorHandler.js';

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token missing', ERROR_CODES.UNAUTHORIZED);
  }

  const payload = verifyAccessToken(token);
  const user = await User.findById(payload.sub);

  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account is unavailable or deactivated', ERROR_CODES.UNAUTHORIZED);
  }

  req.user = user;
  req.auth = { userId: user._id.toString(), role: user.role };
  next();
});

export const requireRole = (...allowedRoles) => (req, _res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'Authentication required', ERROR_CODES.UNAUTHORIZED));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(
        403,
        'You do not have permission to perform this action',
        ERROR_CODES.FORBIDDEN
      )
    );
  }

  return next();
};
