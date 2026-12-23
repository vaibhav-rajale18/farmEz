import mongoose from 'mongoose';

export const OFFER_STATUSES = Object.freeze([
  'pending',
  'accepted',
  'rejected',
  'countered',
  'cancelled',
]);

const offerSchema = new mongoose.Schema(
  {
    listing: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ProduceListing',
      required: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    offeredPricePerUnit: {
      type: Number,
      required: true,
      min: [1, 'Offer price must be positive'],
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.1, 'Quantity must be positive'],
    },
    message: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    counterPricePerUnit: {
      type: Number,
      min: [1, 'Counter price must be positive'],
      default: null,
    },
    counterNote: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    status: {
      type: String,
      enum: OFFER_STATUSES,
      default: 'pending',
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

offerSchema.index({ farmer: 1, status: 1, createdAt: -1 }, { name: 'offer_farmer_status_idx' });
offerSchema.index({ buyer: 1, status: 1, createdAt: -1 }, { name: 'offer_buyer_status_idx' });
offerSchema.index({ listing: 1, status: 1 }, { name: 'offer_listing_status_idx' });

export const Offer = mongoose.models.Offer || mongoose.model('Offer', offerSchema);
