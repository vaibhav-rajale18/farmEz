import mongoose from 'mongoose';

const isTransactionUnsupported = (err) => {
  const msg = String(err?.message || '');
  return (
    err?.code === 20 ||
    err?.codeName === 'IllegalOperation' ||
    msg.includes('Transaction numbers are only allowed') ||
    msg.includes('replica set') ||
    msg.includes('Standalone')
  );
};

let transactionsSupportedCache = null;

/**
 * Runs an async operation inside a MongoDB transaction when supported (replica set / mongos).
 * On standalone MongoDB instances, safely falls back to executing without a session so callers
 * can rely on atomic conditional findOneAndUpdate operations plus compensation rollback.
 */
export const runWithTransactionFallback = async (work) => {
  if (transactionsSupportedCache === false) {
    return work(null, false);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session, true);
    });
    transactionsSupportedCache = true;
    return result;
  } catch (err) {
    if (isTransactionUnsupported(err)) {
      transactionsSupportedCache = false;
      return work(null, false);
    }
    throw err;
  } finally {
    await session.endSession();
  }
};
