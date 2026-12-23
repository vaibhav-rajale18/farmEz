import mongoose from 'mongoose';

export const DEAL_STATUSES = Object.freeze(['confirmed', 'completed', 'cancelled']);

const dealSchema = new mongoose.Schema(
  {
    dealNumber: {
      type: String,
      required: true,
      trim: true,
    },
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: true,
    },
    offer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Offer',
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cropName: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.1,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    agreedPricePerUnit: {
      type: Number,
      required: true,
      min: 1,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 1,
    },
    status: {
      type: String,
      enum: DEAL_STATUSES,
      default: 'confirmed',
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

dealSchema.index({ dealNumber: 1 }, { unique: true, name: 'unique_deal_number_idx' });
dealSchema.index({ offer: 1 }, { unique: true, name: 'unique_deal_offer_idx' });
dealSchema.index({ farmer: 1, createdAt: -1 }, { name: 'deal_farmer_created_idx' });
dealSchema.index({ buyer: 1, createdAt: -1 }, { name: 'deal_buyer_created_idx' });

export const Deal = mongoose.models.Deal || mongoose.model('Deal', dealSchema);
