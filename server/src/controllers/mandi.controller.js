import {
  aggregateMandiTrends,
  compareMarketsByCrop,
  getMandiMetadata,
  queryMandiPrices,
  tryFetchExternalMandiPrices,
} from '../services/mandiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getPrices = asyncHandler(async (req, res) => {
  const external = await tryFetchExternalMandiPrices(req.query);
  if (external) {
    return res.status(200).json({
      success: true,
      data: {
        prices: external,
        source: 'live',
        pagination: {
          page: req.query.page,
          limit: req.query.limit,
          total: external.length,
          totalPages: 1,
        },
      },
    });
  }

  const data = await queryMandiPrices(req.query);
  res.status(200).json({ success: true, data });
});

export const getTrends = asyncHandler(async (req, res) => {
  const data = await aggregateMandiTrends(req.query);
  res.status(200).json({ success: true, data });
});

export const getCompare = asyncHandler(async (req, res) => {
  const data = await compareMarketsByCrop(req.query);
  res.status(200).json({ success: true, data });
});

export const getCrops = asyncHandler(async (_req, res) => {
  const data = await getMandiMetadata();
  res.status(200).json({ success: true, data });
});
