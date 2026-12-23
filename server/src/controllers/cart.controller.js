import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const FREE_DELIVERY_THRESHOLD = 999;
export const STANDARD_DELIVERY_FEE = 60;

export const computeOrderTotals = (subtotal) => {
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  return {
    subtotal: Math.round(subtotal * 100) / 100,
    deliveryFee,
    total: Math.round((subtotal + deliveryFee) * 100) / 100,
  };
};

const hydrateCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })
    .populate({
      path: 'items.product',
      select: 'title slug sku brand price mrp stock unit images isActive category',
      populate: { path: 'category', select: 'name slug' },
    })
    .lean();

  if (!cart || !cart.items?.length) {
    return {
      items: [],
      itemCount: 0,
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      hasStockIssues: false,
    };
  }

  let subtotal = 0;
  let itemCount = 0;
  let hasStockIssues = false;

  const items = cart.items
    .filter((entry) => entry.product)
    .map((entry) => {
      const p = entry.product;
      const inStock = Boolean(p.isActive && p.stock >= entry.quantity);
      if (!inStock) hasStockIssues = true;

      const lineSubtotal = p.price * entry.quantity;
      subtotal += lineSubtotal;
      itemCount += entry.quantity;

      return {
        product: {
          id: p._id.toString(),
          title: p.title,
          slug: p.slug,
          sku: p.sku,
          brand: p.brand,
          price: p.price,
          mrp: p.mrp,
          stock: p.stock,
          unit: p.unit,
          images: p.images,
          isActive: p.isActive,
          category: p.category
            ? { id: p.category._id?.toString(), name: p.category.name, slug: p.category.slug }
            : null,
        },
        quantity: entry.quantity,
        priceSnapshot: entry.priceSnapshot,
        priceChanged: entry.priceSnapshot !== p.price,
        lineSubtotal: Math.round(lineSubtotal * 100) / 100,
        inStock,
      };
    });

  const totals = computeOrderTotals(subtotal);

  return {
    items,
    itemCount,
    ...totals,
    freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
    hasStockIssues,
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const cart = await hydrateCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart },
  });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity } = req.body;

  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable', ERROR_CODES.NOT_FOUND);
  }

  if (product.stock < 1) {
    throw new ApiError(
      409,
      `${product.title} is currently out of stock`,
      ERROR_CODES.INSUFFICIENT_STOCK
    );
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    if (quantity > product.stock) {
      throw new ApiError(
        409,
        `Only ${product.stock} ${product.unit} available in stock`,
        ERROR_CODES.INSUFFICIENT_STOCK
      );
    }
    cart = await Cart.create({
      user: req.user._id,
      items: [{ product: product._id, quantity, priceSnapshot: product.price }],
    });
  } else {
    const existing = cart.items.find(
      (item) => item.product.toString() === product._id.toString()
    );
    const nextQty = existing ? existing.quantity + quantity : quantity;

    if (nextQty > product.stock) {
      throw new ApiError(
        409,
        `Only ${product.stock} ${product.unit} available for ${product.title}`,
        ERROR_CODES.INSUFFICIENT_STOCK
      );
    }

    if (existing) {
      existing.quantity = nextQty;
      existing.priceSnapshot = product.price;
    } else {
      cart.items.push({
        product: product._id,
        quantity: nextQty,
        priceSnapshot: product.price,
      });
    }
    await cart.save();
  }

  const hydrated = await hydrateCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart: hydrated },
  });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  const product = await Product.findOne({ _id: productId, isActive: true }).lean();
  if (!product) {
    throw new ApiError(404, 'Product not found or unavailable', ERROR_CODES.NOT_FOUND);
  }

  if (quantity > product.stock) {
    throw new ApiError(
      409,
      `Only ${product.stock} ${product.unit} available for ${product.title}`,
      ERROR_CODES.INSUFFICIENT_STOCK
    );
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Cart item not found', ERROR_CODES.NOT_FOUND);
  }

  const existing = cart.items.find((item) => item.product.toString() === productId);
  if (!existing) {
    throw new ApiError(404, 'Product is not in your cart', ERROR_CODES.NOT_FOUND);
  }

  existing.quantity = quantity;
  existing.priceSnapshot = product.price;
  await cart.save();

  const hydrated = await hydrateCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart: hydrated },
  });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  await Cart.updateOne(
    { user: req.user._id },
    { $pull: { items: { product: productId } } }
  );

  const hydrated = await hydrateCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart: hydrated },
  });
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } });
  const hydrated = await hydrateCart(req.user._id);
  res.status(200).json({
    success: true,
    data: { cart: hydrated },
  });
});
