import { env } from '../config/env.js';
import { MandiPrice } from '../models/MandiPrice.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Optional hook for an external Agmarknet / Data.gov.in style API.
 * Returns null if unconfigured or unreachable so callers fall back cleanly to MongoDB.
 */
export const tryFetchExternalMandiPrices = async ({ cropName, district, state }) => {
  if (!env.MANDI_API_URL) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = new URL(env.MANDI_API_URL);
    if (cropName) url.searchParams.set('cropName', cropName);
    if (district) url.searchParams.set('district', district);
    if (state) url.searchParams.set('state', state);

    const headers = { Accept: 'application/json' };
    if (env.MANDI_API_KEY) headers.Authorization = `Bearer ${env.MANDI_API_KEY}`;

    const res = await fetch(url.toString(), { headers, signal: controller.signal });
    if (!res.ok) return null;
    const data = await res.json();
    if (!Array.isArray(data?.prices)) return null;
    return data.prices;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

export const queryMandiPrices = async ({
  cropName,
  district,
  state,
  startDate,
  endDate,
  page = 1,
  limit = 20,
  sort = 'date_desc',
}) => {
  const filter = {};
  if (cropName) filter.cropName = { $regex: new RegExp(`^${escapeRegex(cropName)}$`, 'i') };
  if (district) filter.district = { $regex: new RegExp(`^${escapeRegex(district)}$`, 'i') };
  if (state) filter.state = { $regex: new RegExp(`^${escapeRegex(state)}$`, 'i') };

  if (startDate || endDate) {
    filter.priceDate = {};
    if (startDate) filter.priceDate.$gte = new Date(startDate);
    if (endDate) filter.priceDate.$lte = new Date(endDate);
  }

  const sortMap = {
    date_desc: { priceDate: -1, cropName: 1 },
    date_asc: { priceDate: 1, cropName: 1 },
    modal_desc: { modalPrice: -1, priceDate: -1 },
    modal_asc: { modalPrice: 1, priceDate: -1 },
  };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    MandiPrice.find(filter)
      .sort(sortMap[sort] || sortMap.date_desc)
      .skip(skip)
      .limit(limit)
      .lean(),
    MandiPrice.countDocuments(filter),
  ]);

  return {
    prices: items.map(({ _id, ...rest }) => ({ id: _id.toString(), ...rest })),
    source: 'database',
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const aggregateMandiTrends = async ({
  cropName,
  district,
  state,
  period = '30d',
}) => {
  const days = period === '7d' ? 7 : period === '90d' ? 90 : 30;
  const latestDoc = await MandiPrice.findOne(
    cropName ? { cropName: { $regex: new RegExp(`^${escapeRegex(cropName)}$`, 'i') } } : {}
  )
    .sort({ priceDate: -1 })
    .select('priceDate')
    .lean();

  const anchorDate = latestDoc?.priceDate ? new Date(latestDoc.priceDate) : new Date();
  const fromDate = new Date(anchorDate);
  fromDate.setUTCDate(fromDate.getUTCDate() - (days - 1));
  fromDate.setUTCHours(0, 0, 0, 0);

  const match = { priceDate: { $gte: fromDate, $lte: anchorDate } };
  if (cropName) match.cropName = { $regex: new RegExp(`^${escapeRegex(cropName)}$`, 'i') };
  if (district) match.district = { $regex: new RegExp(`^${escapeRegex(district)}$`, 'i') };
  if (state) match.state = { $regex: new RegExp(`^${escapeRegex(state)}$`, 'i') };

  const groupFormat = period === '90d' ? '%Y-W%V' : '%Y-%m-%d';

  const series = await MandiPrice.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: groupFormat, date: '$priceDate' } },
        avgModalPrice: { $avg: '$modalPrice' },
        minPrice: { $min: '$minPrice' },
        maxPrice: { $max: '$maxPrice' },
        sampleCount: { $sum: 1 },
        unit: { $first: '$unit' },
      },
    },
    { $sort: { _id: 1 } },
    {
      $project: {
        _id: 0,
        bucket: '$_id',
        avgModalPrice: { $round: ['$avgModalPrice', 0] },
        minPrice: { $round: ['$minPrice', 0] },
        maxPrice: { $round: ['$maxPrice', 0] },
        spread: { $round: [{ $subtract: ['$maxPrice', '$minPrice'] }, 0] },
        sampleCount: 1,
        unit: 1,
      },
    },
  ]);

  let changePct = 0;
  let overallAvg = 0;
  let highestPrice = 0;
  let lowestPrice = 0;

  if (series.length > 0) {
    const firstVal = series[0].avgModalPrice;
    const lastVal = series[series.length - 1].avgModalPrice;
    if (firstVal > 0) {
      changePct = Math.round(((lastVal - firstVal) / firstVal) * 1000) / 10;
    }
    overallAvg = Math.round(
      series.reduce((sum, pt) => sum + pt.avgModalPrice, 0) / series.length
    );
    highestPrice = Math.max(...series.map((pt) => pt.maxPrice));
    lowestPrice = Math.min(...series.map((pt) => pt.minPrice));
  }

  return {
    period,
    cropName: cropName || 'All',
    district: district || 'All',
    unit: series[0]?.unit || 'quintal',
    summary: {
      avgModalPrice: overallAvg,
      highestPrice,
      lowestPrice,
      changePct,
      dataPoints: series.length,
    },
    series,
  };
};

export const compareMarketsByCrop = async ({ cropName }) => {
  const match = {};
  if (cropName) match.cropName = { $regex: new RegExp(`^${escapeRegex(cropName)}$`, 'i') };

  const markets = await MandiPrice.aggregate([
    { $match: match },
    { $sort: { priceDate: -1 } },
    {
      $group: {
        _id: { marketName: '$marketName', district: '$district', state: '$state' },
        cropName: { $first: '$cropName' },
        variety: { $first: '$variety' },
        minPrice: { $first: '$minPrice' },
        maxPrice: { $first: '$maxPrice' },
        modalPrice: { $first: '$modalPrice' },
        unit: { $first: '$unit' },
        priceDate: { $first: '$priceDate' },
      },
    },
    { $sort: { modalPrice: -1 } },
    {
      $project: {
        _id: 0,
        marketName: '$_id.marketName',
        district: '$_id.district',
        state: '$_id.state',
        cropName: 1,
        variety: 1,
        minPrice: 1,
        maxPrice: 1,
        modalPrice: 1,
        unit: 1,
        priceDate: 1,
      },
    },
  ]);

  return {
    cropName,
    highestMarket: markets[0] || null,
    lowestMarket: markets.length ? markets[markets.length - 1] : null,
    markets,
  };
};

export const getMandiMetadata = async () => {
  const [crops, districts, states] = await Promise.all([
    MandiPrice.distinct('cropName'),
    MandiPrice.distinct('district'),
    MandiPrice.distinct('state'),
  ]);

  return {
    crops: crops.sort(),
    districts: districts.sort(),
    states: states.sort(),
  };
};
