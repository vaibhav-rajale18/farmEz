import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 180,
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      maxlength: 60,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    brand: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    price: {
      type: Number,
      required: true,
      min: [0, 'Price cannot be negative'],
    },
    mrp: {
      type: Number,
      required: true,
      min: [0, 'MRP cannot be negative'],
    },
    stock: {
      type: Number,
      required: true,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    cropTags: {
      type: [String],
      default: [],
    },
    specs: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    images: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1200,
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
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

productSchema.index({ slug: 1 }, { unique: true, name: 'unique_product_slug_idx' });
productSchema.index({ sku: 1 }, { unique: true, name: 'unique_product_sku_idx' });
productSchema.index(
  { title: 'text', brand: 'text', cropTags: 'text', description: 'text' },
  { name: 'product_text_search_idx', weights: { title: 10, brand: 5, cropTags: 4, description: 1 } }
);
productSchema.index({ isActive: 1, category: 1, price: 1 }, { name: 'product_active_cat_price_idx' });
productSchema.index({ isActive: 1, ratingAvg: -1, createdAt: -1 }, { name: 'product_active_rating_idx' });
productSchema.index({ isActive: 1, cropTags: 1 }, { name: 'product_active_crop_idx' });

export const Product =
  mongoose.models.Product || mongoose.model('Product', productSchema);
