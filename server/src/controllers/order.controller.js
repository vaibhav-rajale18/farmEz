import crypto from 'node:crypto';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { Cart } from '../models/Cart.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { runWithTransactionFallback } from '../utils/withTransaction.js';
import { computeOrderTotals } from './cart.controller.js';

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `FEZ-${datePart}-${rand}`;
};

export const createOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod } = req.body;
  const userId = req.user._id;

  const order = await runWithTransactionFallback(async (session, inTx) => {
    const cartQuery = Cart.findOne({ user: userId });
    if (session) cartQuery.session(session);
    const cart = await cartQuery;

    if (!cart || !cart.items.length) {
      throw new ApiError(400, 'Your cart is empty', ERROR_CODES.EMPTY_CART);
    }

    const decremented = [];
    const orderItems = [];
    let subtotal = 0;

    try {
      for (const item of cart.items) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { new: true, ...(session ? { session } : {}) }
        );

        if (!updatedProduct) {
          const exists = await Product.findById(item.product)
            .select('title stock isActive unit')
            .session(session || null)
            .lean();

          if (!exists || !exists.isActive) {
            throw new ApiError(
              409,
              'One of the products in your cart is no longer available',
              ERROR_CODES.CONFLICT
            );
          }

          throw new ApiError(
            409,
            `Insufficient stock for ${exists.title}. Available: ${exists.stock} ${exists.unit}`,
            ERROR_CODES.INSUFFICIENT_STOCK
          );
        }

        decremented.push({ productId: updatedProduct._id, quantity: item.quantity });

        const lineSubtotal = Math.round(updatedProduct.price * item.quantity * 100) / 100;
        subtotal += lineSubtotal;

        orderItems.push({
          product: updatedProduct._id,
          title: updatedProduct.title,
          unit: updatedProduct.unit,
          price: updatedProduct.price,
          quantity: item.quantity,
          subtotal: lineSubtotal,
        });
      }

      const totals = computeOrderTotals(subtotal);
      const paymentStatus = paymentMethod === 'upi' ? 'paid' : 'pending';

      const [created] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            user: userId,
            items: orderItems,
            shippingAddress,
            paymentMethod,
            paymentStatus,
            orderStatus: 'placed',
            ...totals,
            statusHistory: [
              {
                status: 'placed',
                note:
                  paymentMethod === 'upi'
                    ? 'Order placed and Mock UPI payment confirmed'
                    : 'Order placed with Cash on Delivery',
                updatedBy: userId,
                updatedAt: new Date(),
              },
            ],
          },
        ],
        session ? { session } : {}
      );

      await Cart.updateOne(
        { _id: cart._id },
        { $set: { items: [] } },
        session ? { session } : {}
      );

      return created;
    } catch (err) {
      // On standalone MongoDB (no transaction session), explicitly compensate decremented stock.
      if (!inTx && decremented.length > 0) {
        await Promise.all(
          decremented.map((entry) =>
            Product.updateOne(
              { _id: entry.productId },
              { $inc: { stock: entry.quantity } }
            )
          )
        );
      }
      throw err;
    }
  });

  res.status(201).json({
    success: true,
    data: {
      order: order.toJSON(),
    },
  });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { page, limit, status } = req.query;
  const isAdmin = req.user.role === 'admin';

  const filter = isAdmin ? {} : { user: req.user._id };
  if (status) filter.orderStatus = status;

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      orders: orders.map(({ _id, user, ...rest }) => ({
        id: _id.toString(),
        ...rest,
        user: user
          ? {
              id: user._id.toString(),
              name: user.name,
              email: user.email,
              phone: user.phone,
              role: user.role,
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

export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await Order.findById(id)
    .populate('user', 'name email phone role')
    .populate('statusHistory.updatedBy', 'name role')
    .lean();

  if (!order) {
    throw new ApiError(404, 'Order not found', ERROR_CODES.NOT_FOUND);
  }

  const isOwner = order.user?._id?.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You do not have permission to view this order', ERROR_CODES.FORBIDDEN);
  }

  const { _id, user, statusHistory, ...rest } = order;

  res.status(200).json({
    success: true,
    data: {
      order: {
        id: _id.toString(),
        ...rest,
        user: user
          ? {
              id: user._id.toString(),
              name: user.name,
              email: user.email,
              phone: user.phone,
              role: user.role,
            }
          : null,
        statusHistory: (statusHistory || []).map((entry) => ({
          ...entry,
          updatedBy: entry.updatedBy
            ? {
                id: entry.updatedBy._id?.toString(),
                name: entry.updatedBy.name,
                role: entry.updatedBy.role,
              }
            : null,
        })),
      },
    },
  });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, note } = req.body;

  const order = await Order.findById(id);
  if (!order) {
    throw new ApiError(404, 'Order not found', ERROR_CODES.NOT_FOUND);
  }

  if (order.orderStatus === 'cancelled') {
    throw new ApiError(
      409,
      'Cancelled orders cannot transition to another status',
      ERROR_CODES.INVALID_TRANSITION
    );
  }

  // If admin cancels an order, restore inventory stock cleanly.
  if (status === 'cancelled' && order.orderStatus !== 'cancelled') {
    await Promise.all(
      order.items.map((item) =>
        Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })
      )
    );
    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
    }
  } else if (status === 'delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }

  order.orderStatus = status;
  order.statusHistory.push({
    status,
    note: note || `Status updated to ${status}`,
    updatedBy: req.user._id,
    updatedAt: new Date(),
  });

  await order.save();

  res.status(200).json({
    success: true,
    data: {
      order: order.toJSON(),
    },
  });
});
