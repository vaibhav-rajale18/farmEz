import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: 80,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    icon: {
      type: String,
      trim: true,
      default: 'Leaf',
      maxlength: 40,
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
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

categorySchema.index({ slug: 1 }, { unique: true, name: 'unique_category_slug_idx' });
categorySchema.index({ parent: 1, name: 1 }, { name: 'category_parent_name_idx' });

export const Category =
  mongoose.models.Category || mongoose.model('Category', categorySchema);
