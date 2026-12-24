import mongoose from 'mongoose';

const mandiPriceSchema = new mongoose.Schema(
  {
    cropName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    variety: {
      type: String,
      trim: true,
      default: 'FAQ',
      maxlength: 80,
    },
    marketName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    district: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    state: {
      type: String,
      required: true,
      trim: true,
      default: 'Maharashtra',
      maxlength: 80,
    },
    minPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    maxPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    modalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    unit: {
      type: String,
      trim: true,
      default: 'quintal',
      maxlength: 30,
    },
    priceDate: {
      type: Date,
      required: true,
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

mandiPriceSchema.index(
  { cropName: 1, district: 1, priceDate: -1 },
  { name: 'mandi_crop_district_date_idx' }
);
mandiPriceSchema.index({ marketName: 1, priceDate: -1 }, { name: 'mandi_market_date_idx' });
mandiPriceSchema.index(
  { cropName: 1, marketName: 1, priceDate: 1 },
  { unique: true, name: 'unique_mandi_crop_market_date_idx' }
);

export const MandiPrice =
  mongoose.models.MandiPrice || mongoose.model('MandiPrice', mandiPriceSchema);
