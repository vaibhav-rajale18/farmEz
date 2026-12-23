import { getDbStatus } from '../config/db.js';
import { env } from '../config/env.js';

export const getHealth = (_req, res) => {
  const dbStatus = getDbStatus();
  const isHealthy = dbStatus === 'connected';

  res.status(isHealthy ? 200 : 503).json({
    success: true,
    data: {
      status: isHealthy ? 'ok' : 'degraded',
      service: 'farmez-api',
      environment: env.NODE_ENV,
      database: dbStatus,
      aiServiceConfigured: Boolean(env.AI_CHATBOT_API_URL),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
};
