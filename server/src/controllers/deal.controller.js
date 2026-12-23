import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { Deal } from '../models/Deal.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const formatDeal = (doc) => {
  if (!doc) return null;
  const { _id, farmer, buyer, listing, ...rest } = doc;
  return {
    id: _id.toString(),
    ...rest,
    farmer:
      farmer && typeof farmer === 'object' && farmer._id
        ? { id: farmer._id.toString(), name: farmer.name, phone: farmer.phone, location: farmer.location }
        : farmer,
    buyer:
      buyer && typeof buyer === 'object' && buyer._id
        ? { id: buyer._id.toString(), name: buyer.name, phone: buyer.phone, location: buyer.location }
        : buyer,
    listing:
      listing && typeof listing === 'object' && listing._id
        ? {
            id: listing._id.toString(),
            cropName: listing.cropName,
            variety: listing.variety,
            grade: listing.grade,
            location: listing.location,
          }
        : listing,
  };
};

export const listDeals = asyncHandler(async (req, res) => {
  const filter =
    req.user.role === 'admin'
      ? {}
      : { $or: [{ farmer: req.user._id }, { buyer: req.user._id }] };

  const deals = await Deal.find(filter)
    .populate('farmer', 'name phone location')
    .populate('buyer', 'name phone location')
    .populate('listing', 'cropName variety grade location')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    data: {
      deals: deals.map(formatDeal),
    },
  });
});

export const getDealById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deal = await Deal.findById(id)
    .populate('farmer', 'name phone location')
    .populate('buyer', 'name phone location')
    .populate('listing', 'cropName variety grade location harvestDate')
    .lean();

  if (!deal) {
    throw new ApiError(404, 'Deal not found', ERROR_CODES.NOT_FOUND);
  }

  const userId = req.user._id.toString();
  const isParticipant =
    deal.farmer?._id?.toString() === userId || deal.buyer?._id?.toString() === userId;

  if (!isParticipant && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this deal', ERROR_CODES.FORBIDDEN);
  }

  res.status(200).json({
    success: true,
    data: {
      deal: formatDeal(deal),
    },
  });
});
