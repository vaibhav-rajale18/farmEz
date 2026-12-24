import mongoose from 'mongoose';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { Deal } from '../models/Deal.js';
import { FarmExpense } from '../models/FarmExpense.js';
import { FarmRevenue } from '../models/FarmRevenue.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildFilter = (userId, { season, cropName, category } = {}) => {
  const filter = { user: new mongoose.Types.ObjectId(userId) };
  if (season) filter.season = { $regex: new RegExp(`^${escapeRegex(season)}$`, 'i') };
  if (cropName) filter.cropName = { $regex: new RegExp(`^${escapeRegex(cropName)}$`, 'i') };
  if (category) filter.category = category;
  return filter;
};

const inferSeason = (dateObj) => {
  const month = new Date(dateObj).getMonth() + 1;
  const year = new Date(dateObj).getFullYear();
  if (month >= 6 && month <= 10) return `Kharif ${year}`;
  if (month >= 11 || month <= 3) return `Rabi ${year}`;
  return `Zaid ${year}`;
};

// Expenses CRUD
export const listExpenses = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.user._id, req.query);
  const expenses = await FarmExpense.find(filter).sort({ date: -1, createdAt: -1 }).lean();

  res.status(200).json({
    success: true,
    data: {
      expenses: expenses.map(({ _id, ...rest }) => ({ id: _id.toString(), ...rest })),
    },
  });
});

export const createExpense = asyncHandler(async (req, res) => {
  const expense = await FarmExpense.create({
    user: req.user._id,
    ...req.body,
  });

  res.status(201).json({
    success: true,
    data: { expense: expense.toJSON() },
  });
});

export const updateExpense = asyncHandler(async (req, res) => {
  const expense = await FarmExpense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, 'Expense record not found', ERROR_CODES.NOT_FOUND);
  }
  if (expense.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to edit this expense', ERROR_CODES.FORBIDDEN);
  }

  Object.assign(expense, req.body);
  await expense.save();

  res.status(200).json({
    success: true,
    data: { expense: expense.toJSON() },
  });
});

export const deleteExpense = asyncHandler(async (req, res) => {
  const expense = await FarmExpense.findById(req.params.id);
  if (!expense) {
    throw new ApiError(404, 'Expense record not found', ERROR_CODES.NOT_FOUND);
  }
  if (expense.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to delete this expense', ERROR_CODES.FORBIDDEN);
  }

  await FarmExpense.deleteOne({ _id: expense._id });
  res.status(200).json({
    success: true,
    data: { message: 'Expense deleted', id: expense._id.toString() },
  });
});

// Revenues CRUD
export const listRevenues = asyncHandler(async (req, res) => {
  const filter = buildFilter(req.user._id, req.query);
  delete filter.category;
  const revenues = await FarmRevenue.find(filter).sort({ date: -1, createdAt: -1 }).lean();

  res.status(200).json({
    success: true,
    data: {
      revenues: revenues.map(({ _id, ...rest }) => ({ id: _id.toString(), ...rest })),
    },
  });
});

export const createRevenue = asyncHandler(async (req, res) => {
  const { season, cropName, quantity, unit, pricePerUnit, buyerName, date } = req.body;
  const totalAmount = Math.round(quantity * pricePerUnit * 100) / 100;

  const revenue = await FarmRevenue.create({
    user: req.user._id,
    season,
    cropName,
    quantity,
    unit,
    pricePerUnit,
    totalAmount,
    buyerName,
    date,
    source: 'manual',
  });

  res.status(201).json({
    success: true,
    data: { revenue: revenue.toJSON() },
  });
});

export const deleteRevenue = asyncHandler(async (req, res) => {
  const revenue = await FarmRevenue.findById(req.params.id);
  if (!revenue) {
    throw new ApiError(404, 'Revenue record not found', ERROR_CODES.NOT_FOUND);
  }
  if (revenue.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, 'You do not have permission to delete this revenue', ERROR_CODES.FORBIDDEN);
  }

  await FarmRevenue.deleteOne({ _id: revenue._id });
  res.status(200).json({
    success: true,
    data: { message: 'Revenue deleted', id: revenue._id.toString() },
  });
});

// Auto-sync confirmed Direct Harvest Exchange deals into FarmRevenue
export const syncDealsToRevenue = asyncHandler(async (req, res) => {
  const deals = await Deal.find({
    farmer: req.user._id,
    status: { $in: ['confirmed', 'completed'] },
  })
    .populate('buyer', 'name')
    .lean();

  let syncedCount = 0;
  for (const deal of deals) {
    const exists = await FarmRevenue.exists({ user: req.user._id, dealRef: deal._id });
    if (exists) continue;

    await FarmRevenue.create({
      user: req.user._id,
      season: inferSeason(deal.createdAt),
      cropName: deal.cropName,
      quantity: deal.quantity,
      unit: deal.unit,
      pricePerUnit: deal.agreedPricePerUnit,
      totalAmount: deal.totalAmount,
      buyerName: deal.buyer?.name || 'FarmEZ Buyer',
      date: deal.createdAt || new Date(),
      source: 'deal',
      dealRef: deal._id,
    });
    syncedCount += 1;
  }

  res.status(200).json({
    success: true,
    data: {
      syncedCount,
      totalDealsChecked: deals.length,
    },
  });
});

// Aggregated P&L Summary
export const getFinanceSummary = asyncHandler(async (req, res) => {
  const match = buildFilter(req.user._id, req.query);
  delete match.category;

  const [
    expenseTotals,
    revenueTotals,
    categoryBreakdown,
    monthlyExpenses,
    monthlyRevenues,
    cropExpenses,
    cropRevenues,
    seasonsExp,
    seasonsRev,
  ] = await Promise.all([
    FarmExpense.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
    FarmRevenue.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$totalAmount' } } },
    ]),
    FarmExpense.aggregate([
      { $match: match },
      { $group: { _id: '$category', amount: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { amount: -1 } },
      { $project: { _id: 0, category: '$_id', amount: { $round: ['$amount', 2] }, count: 1 } },
    ]),
    FarmExpense.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          expenses: { $sum: '$amount' },
        },
      },
    ]),
    FarmRevenue.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$date' } },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
    FarmExpense.aggregate([
      { $match: match },
      { $group: { _id: '$cropName', expenses: { $sum: '$amount' } } },
    ]),
    FarmRevenue.aggregate([
      { $match: match },
      { $group: { _id: '$cropName', revenue: { $sum: '$totalAmount' } } },
    ]),
    FarmExpense.distinct('season', { user: req.user._id }),
    FarmRevenue.distinct('season', { user: req.user._id }),
  ]);

  const totalExpenses = Math.round((expenseTotals[0]?.total || 0) * 100) / 100;
  const totalRevenue = Math.round((revenueTotals[0]?.total || 0) * 100) / 100;
  const netProfitLoss = Math.round((totalRevenue - totalExpenses) * 100) / 100;
  const profitMarginPct =
    totalRevenue > 0 ? Math.round((netProfitLoss / totalRevenue) * 1000) / 10 : 0;

  // Merge monthly cashflow
  const monthMap = new Map();
  for (const row of monthlyExpenses) {
    monthMap.set(row._id, { month: row._id, revenue: 0, expenses: Math.round(row.expenses * 100) / 100 });
  }
  for (const row of monthlyRevenues) {
    const existing = monthMap.get(row._id) || { month: row._id, revenue: 0, expenses: 0 };
    existing.revenue = Math.round(row.revenue * 100) / 100;
    monthMap.set(row._id, existing);
  }
  const monthlyCashflow = [...monthMap.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((m) => ({
      ...m,
      net: Math.round((m.revenue - m.expenses) * 100) / 100,
    }));

  // Merge crop-wise P&L
  const cropMap = new Map();
  for (const row of cropExpenses) {
    cropMap.set(row._id, { cropName: row._id, revenue: 0, expenses: Math.round(row.expenses * 100) / 100 });
  }
  for (const row of cropRevenues) {
    const existing = cropMap.get(row._id) || { cropName: row._id, revenue: 0, expenses: 0 };
    existing.revenue = Math.round(row.revenue * 100) / 100;
    cropMap.set(row._id, existing);
  }
  const cropWisePnL = [...cropMap.values()]
    .map((c) => {
      const net = Math.round((c.revenue - c.expenses) * 100) / 100;
      const marginPct = c.revenue > 0 ? Math.round((net / c.revenue) * 1000) / 10 : 0;
      return { ...c, net, marginPct };
    })
    .sort((a, b) => b.net - a.net);

  const seasons = [...new Set([...seasonsExp, ...seasonsRev])].sort();

  res.status(200).json({
    success: true,
    data: {
      totalExpenses,
      totalRevenue,
      netProfitLoss,
      profitMarginPct,
      categoryBreakdown,
      monthlyCashflow,
      cropWisePnL,
      seasons,
    },
  });
});
