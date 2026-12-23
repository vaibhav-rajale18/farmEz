import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const updateMe = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'phone', 'location', 'landSizeAcres', 'preferredLanguage'];
  const updates = {};

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  if (updates.phone) {
    const existingPhone = await User.findOne({
      phone: updates.phone,
      _id: { $ne: req.user._id },
    }).select('_id');

    if (existingPhone) {
      throw new ApiError(
        409,
        'An account with this phone number already exists',
        ERROR_CODES.PHONE_ALREADY_EXISTS
      );
    }
  }

  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!updatedUser) {
    throw new ApiError(404, 'User not found', ERROR_CODES.NOT_FOUND);
  }

  res.status(200).json({
    success: true,
    data: {
      user: updatedUser.toJSON(),
    },
  });
});

export const getUserStats = asyncHandler(async (_req, res) => {
  const [counts, total] = await Promise.all([
    User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
        },
      },
    ]),
    User.countDocuments(),
  ]);

  const byRole = { farmer: 0, buyer: 0, admin: 0 };
  for (const item of counts) {
    if (item._id in byRole) {
      byRole[item._id] = item.count;
    }
  }

  res.status(200).json({
    success: true,
    data: {
      totalUsers: total,
      byRole,
    },
  });
});
