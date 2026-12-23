import { env } from '../config/env.js';
import { REFRESH_COOKIE_NAME } from '../constants/errorCodes.js';
import { parseDurationToMs } from './tokens.js';

const getBaseCookieOptions = () => ({
  httpOnly: true,
  secure: env.isProduction ? true : env.COOKIE_SECURE,
  sameSite: env.COOKIE_SAME_SITE,
  path: '/api/auth',
});

export const setRefreshTokenCookie = (res, token) => {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    ...getBaseCookieOptions(),
    maxAge: parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN),
  });
};

export const clearRefreshTokenCookie = (res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    ...getBaseCookieOptions(),
  });
};
