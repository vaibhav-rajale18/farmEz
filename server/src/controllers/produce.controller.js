import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { ProduceListing } from '../models/ProduceListing.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatListing = (doc) => {
  if (!doc) return null;
  const { _id, farmer, ...rest } = doc;
  return {
    id: _id.toString(),
    ...rest,
    farmer:
      farmer && typeof farmer === 'object' && farmer._id
        ? {
            id: farmer._id.toString(),
            name: farmer.name,
            phone: farmer.phone,
            location: farmer.location,
            landSizeAcres: farmer.landSizeAcres,
          }
        : farmer,
  };
};

export const listProduce = asyncHandler(async (req, res) => {
  const { page, limit, q, category, state, district, status, mine, sort } = req.query;

  const filter = {};

  if (mine) {
    filter.farmer = req.user._id;
    if (status) filter.status = status;
  } else {
    filter.status = status || 'active';
  }

  if (category) filter.category = category;
  if (state) filter['location.state'] = { $regex: new RegExp(`^${escapeRegex(state)}$`, 'i') };
  if (district) {
    filter['location.district'] = { $regex: new RegExp(escapeRegex(district), 'i') };
  }
  if (q) filter.$text = { $search: q };

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { expectedPricePerUnit: 1, createdAt: -1 },
    price_desc: { expectedPricePerUnit: -1, createdAt: -1 },
    qty_desc: { availableQty: -1, createdAt: -1 },
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    ProduceListing.find(filter)
      .populate('farmer', 'name phone location landSizeAcres')
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limit)
      .lean(),
    ProduceListing.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      listings: items.map(formatListing),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getProduceById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const listing = await ProduceListing.findById(id)
    .populate('farmer', 'name phone location landSizeAcres')
    .lean();

  if (!listing) {
    throw new ApiError(404, 'Harvest listing not found', ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: {
      listing: formatListing(listing),
    },
  });
});

export const createProduce = asyncHandler(async (req, res) => {
  const {
    cropName,
    variety,
    category,
    quantity,
    unit,
    expectedPricePerUnit,
    grade,
    harvestDate,
    location,
    description,
    images,
  } = req.body;

  const listing = await ProduceListing.create({
    farmer: req.user._id,
    cropName,
    variety,
    category,
    quantity,
    availableQty: quantity,
    unit,
    expectedPricePerUnit,
    grade,
    harvestDate,
    location,
    description,
    images,
    status: 'active',
  });

  await listing.populate('farmer', 'name phone location landSizeAcres');

  res.status(201).json({
    success: true,
    data: {
      listing: formatListing(listing.toObject()),
    },
  });
});

export const updateProduce = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const listing = await ProduceListing.findById(id);

  if (!listing) {
    throw new ApiError(404, 'Harvest listing not found', ERROR_CODES.NOT_FOUND);
  }

  const isOwner = listing.farmer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(
      403,
      'Only the listing owner or an admin can update this listing',
      ERROR_CODES.FORBIDDEN
    );
  }

  const updatable = [
    'cropName',
    'variety',
    'category',
    'quantity',
    'availableQty',
    'unit',
    'expectedPricePerUnit',
    'grade',
    'harvestDate',
    'location',
    'description',
    'images',
    'status',
  ];

  for (const field of updatable) {
    if (req.body[field] !== undefined) {
      listing[field] = req.body[field];
    }
  }

  if (listing.availableQty > listing.quantity) {
    listing.quantity = listing.availableQty;
  }

  if (listing.availableQty === 0 && listing.status === 'active') {
    listing.status = 'sold';
  }

  await listing.save();
  await listing.populate('farmer', 'name phone location landSizeAcres');

  res.status(200).json({
    success: true,
    data: {
      listing: formatListing(listing.toObject()),
    },
  });
});

export const deleteProduce = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const listing = await ProduceListing.findById(id);

  if (!listing) {
    throw new ApiError(404, 'Harvest listing not found', ERROR_CODES.NOT_FOUND);
  }

  const isOwner = listing.farmer.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(
      403,
      'Only the listing owner or an admin can delete this listing',
      ERROR_CODES.FORBIDDEN
    );
  }

  await ProduceListing.deleteOne({ _id: listing._id });

  res.status(200).json({
    success: true,
    data: {
      message: 'Harvest listing deleted',
      id: listing._id.toString(),
    },
  });
});
