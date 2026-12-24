import mongoose from 'mongoose';

const farmRevenueSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    season: {
      type: String,
      trim: true,
      default: 'Kharif 2026',
      maxlength: 40,
    },
    cropName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.1, 'Quantity must be positive'],
    },
    unit: {
      type: String,
      trim: true,
      default: 'quintal',
      maxlength: 30,
    },
    pricePerUnit: {
      type: Number,
      required: true,
      min: [1, 'Price per unit must be positive'],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: [1, 'Total amount must be positive'],
    },
    buyerName: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    source: {
      type: String,
      enum: ['manual', 'deal'],
      default: 'manual',
    },
    dealRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Deal',
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

farmRevenueSchema.index({ user: 1, date: -1 }, { name: 'revenue_user_date_idx' });
farmRevenueSchema.index({ user: 1, season: 1, cropName: 1 }, { name: 'revenue_user_season_crop_idx' });
farmRevenueSchema.index(
  { user: 1, dealRef: 1 },
  { unique: true, partialFilterExpression: { dealRef: { $type: 'objectId' } }, name: 'unique_revenue_user_deal_idx' }
);

export const FarmRevenue =
  mongoose.models.FarmRevenue || mongoose.model('FarmRevenue', farmRevenueSchema);
