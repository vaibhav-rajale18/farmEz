import mongoose from 'mongoose';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { Category } from '../models/Category.js';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const mapLeanProduct = (doc) => {
  if (!doc) return null;
  const { _id, category, ...rest } = doc;
  return {
    id: _id.toString(),
    ...rest,
    category:
      category && typeof category === 'object' && category._id
        ? {
            id: category._id.toString(),
            name: category.name,
            slug: category.slug,
            icon: category.icon,
          }
        : category,
  };
};

export const listCategories = asyncHandler(async (_req, res) => {
  const [categories, productCounts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(productCounts.map((item) => [item._id.toString(), item.count]));

  res.status(200).json({
    success: true,
    data: {
      categories: categories.map(({ _id, ...rest }) => ({
        id: _id.toString(),
        ...rest,
        productCount: countMap.get(_id.toString()) || 0,
      })),
    },
  });
});

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, q, category, crop, minPrice, maxPrice, sort } = req.query;

  const filter = { isActive: true };

  if (category) {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = new mongoose.Types.ObjectId(category);
    } else {
      const catDoc = await Category.findOne({ slug: category.toLowerCase() })
        .select('_id')
        .lean();
      if (!catDoc) {
        return res.status(200).json({
          success: true,
          data: {
            products: [],
            cropTags: [],
            pagination: { page, limit, total: 0, totalPages: 0 },
          },
        });
      }
      filter.category = catDoc._id;
    }
  }

  if (crop) {
    filter.cropTags = { $regex: new RegExp(`^${escapeRegex(crop)}$`, 'i') };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  if (q) {
    filter.$text = { $search: q };
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, createdAt: -1 },
    price_desc: { price: -1, createdAt: -1 },
    rating: { ratingAvg: -1, ratingCount: -1, createdAt: -1 },
  };

  const sortSpec = q
    ? { score: { $meta: 'textScore' }, ...(sortMap[sort] || sortMap.newest) }
    : sortMap[sort] || sortMap.newest;

  const projection = {
    title: 1,
    slug: 1,
    sku: 1,
    category: 1,
    brand: 1,
    price: 1,
    mrp: 1,
    stock: 1,
    unit: 1,
    cropTags: 1,
    images: 1,
    ratingAvg: 1,
    ratingCount: 1,
    createdAt: 1,
    ...(q ? { score: { $meta: 'textScore' } } : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total, cropTags] = await Promise.all([
    Product.find(filter, projection)
      .populate('category', 'name slug icon')
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
    Product.distinct('cropTags', { isActive: true }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      products: items.map(mapLeanProduct),
      cropTags: cropTags.sort(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;

  const product = await Product.findOne({ slug: slug.toLowerCase(), isActive: true })
    .populate('category', 'name slug description icon')
    .lean();

  if (!product) {
    throw new ApiError(404, 'Product not found', ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: {
      product: mapLeanProduct(product),
    },
  });
});

export const listProductReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page, limit } = req.query;

  const productExists = await Product.exists({ _id: id, isActive: true });
  if (!productExists) {
    throw new ApiError(404, 'Product not found', ERROR_CODES.NOT_FOUND);
  }

  const skip = (page - 1) * limit;
  const [reviews, total] = await Promise.all([
    Review.find({ product: id })
      .populate('user', 'name role location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Review.countDocuments({ product: id }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      reviews: reviews.map(({ _id, user, ...rest }) => ({
        id: _id.toString(),
        ...rest,
        user: user
          ? {
              id: user._id.toString(),
              name: user.name,
              role: user.role,
              location: user.location,
            }
          : null,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const upsertProductReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, title, comment } = req.body;

  const product = await Product.findOne({ _id: id, isActive: true }).select('_id');
  if (!product) {
    throw new ApiError(404, 'Product not found', ERROR_CODES.NOT_FOUND);
  }

  const review = await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    {
      $set: { rating, title, comment },
      $setOnInsert: { product: product._id, user: req.user._id },
    },
    { upsert: true, new: true, runValidators: true }
  ).populate('user', 'name role location');

  // Recalculate ratingAvg and ratingCount using MongoDB aggregation pipeline.
  const [stats] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(product._id) } },
    {
      $group: {
        _id: '$product',
        ratingAvg: { $avg: '$rating' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);

  const ratingAvg = stats ? Math.round(stats.ratingAvg * 10) / 10 : 0;
  const ratingCount = stats ? stats.ratingCount : 0;

  await Product.updateOne(
    { _id: product._id },
    { $set: { ratingAvg, ratingCount } }
  );

  res.status(200).json({
    success: true,
    data: {
      review: review.toJSON(),
      ratingSummary: { ratingAvg, ratingCount },
    },
  });
});
