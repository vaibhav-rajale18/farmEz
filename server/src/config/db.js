import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let listenersRegistered = false;

const registerConnectionListeners = () => {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log(`[db] MongoDB connected (${mongoose.connection.name})`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected');
  });

  mongoose.connection.on('reconnected', () => {
    console.log('[db] MongoDB reconnected');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[db] MongoDB connection error:', err.message);
  });
};

export const connectDB = async () => {
  registerConnectionListeners();

  const maxRetries = env.MONGO_MAX_RETRIES;
  const baseDelay = env.MONGO_RETRY_DELAY_MS;

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      await mongoose.connect(env.MONGO_URI, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10,
      });
      return mongoose.connection;
    } catch (error) {
      const isLastAttempt = attempt === maxRetries;
      console.error(
        `[db] Connection attempt ${attempt}/${maxRetries} failed: ${error.message}`
      );

      if (isLastAttempt) {
        throw new Error(`Failed to connect to MongoDB after ${maxRetries} attempts.`);
      }

      const delay = baseDelay * Math.pow(2, attempt - 1);
      console.log(`[db] Retrying connection in ${delay}ms...`);
      await sleep(delay);
    }
  }
};

export const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false);
    console.log('[db] MongoDB connection closed gracefully');
  }
};

export const getDbStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};
