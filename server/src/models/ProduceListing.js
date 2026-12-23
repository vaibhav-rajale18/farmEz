import mongoose from 'mongoose';

export const PRODUCE_STATUSES = Object.freeze(['active', 'reserved', 'sold', 'archived']);
export const PRODUCE_CATEGORIES = Object.freeze([
  'grains',
  'oilseeds',
  'vegetables',
  'fruits',
  'pulses',
  'cash_crops',
  'spices',
]);
export const PRODUCE_GRADES = Object.freeze(['A+', 'A', 'B', 'FAQ']);
export const PRODUCE_UNITS = Object.freeze(['kg', 'quintal', 'tonne', 'crate', 'bag']);

const produceListingSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
      maxlength: 100,
    },
    variety: {
      type: String,
      trim: true,
      default: '',
      maxlength: 80,
    },
    category: {
      type: String,
      enum: PRODUCE_CATEGORIES,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [0.1, 'Quantity must be greater than 0'],
    },
    availableQty: {
      type: Number,
      required: true,
      min: [0, 'Available quantity cannot be negative'],
    },
    unit: {
      type: String,
      enum: PRODUCE_UNITS,
      required: true,
      default: 'quintal',
    },
    expectedPricePerUnit: {
      type: Number,
      required: true,
      min: [1, 'Expected price must be at least 1'],
    },
    grade: {
      type: String,
      enum: PRODUCE_GRADES,
      default: 'A',
    },
    harvestDate: {
      type: Date,
      required: true,
    },
    location: {
      district: { type: String, required: true, trim: true, maxlength: 80 },
      state: { type: String, required: true, trim: true, maxlength: 80 },
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    images: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: PRODUCE_STATUSES,
      default: 'active',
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

produceListingSchema.index(
  { cropName: 'text', variety: 'text', description: 'text', 'location.district': 'text' },
  { name: 'produce_text_search_idx' }
);
produceListingSchema.index({ status: 1, category: 1, createdAt: -1 }, { name: 'produce_status_cat_idx' });
produceListingSchema.index({ farmer: 1, createdAt: -1 }, { name: 'produce_farmer_created_idx' });
produceListingSchema.index({ status: 1, 'location.state': 1, 'location.district': 1 }, { name: 'produce_location_idx' });

export const ProduceListing =
  mongoose.models.ProduceListing ||
  mongoose.model('ProduceListing', produceListingSchema);
