import mongoose from 'mongoose';

export const EXPENSE_CATEGORIES = Object.freeze([
  'seeds',
  'fertilizer',
  'pesticide',
  'labor',
  'irrigation',
  'machinery',
  'transport',
  'other',
]);

const farmExpenseSchema = new mongoose.Schema(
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
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [1, 'Amount must be positive'],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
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

farmExpenseSchema.index({ user: 1, date: -1 }, { name: 'expense_user_date_idx' });
farmExpenseSchema.index({ user: 1, season: 1, cropName: 1 }, { name: 'expense_user_season_crop_idx' });

export const FarmExpense =
  mongoose.models.FarmExpense || mongoose.model('FarmExpense', farmExpenseSchema);
