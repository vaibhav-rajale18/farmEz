import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { LANGUAGES, ROLES } from '../constants/errorCodes.js';

const locationSchema = new mongoose.Schema(
  {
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
      maxlength: 80,
    },
  },
  { _id: false }
);

const refreshSessionSchema = new mongoose.Schema(
  {
    tokenHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    userAgent: {
      type: String,
      default: '',
      maxlength: 256,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name must be at most 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 15,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ROLES,
        message: 'Role must be one of farmer, buyer, or admin',
      },
      default: 'farmer',
    },
    location: {
      type: locationSchema,
      required: [true, 'Location (district and state) is required'],
    },
    landSizeAcres: {
      type: Number,
      min: [0, 'Land size cannot be negative'],
      max: [100000, 'Land size value is unrealistically large'],
      default: 0,
    },
    preferredLanguage: {
      type: String,
      enum: {
        values: LANGUAGES,
        message: 'Preferred language must be en, mr, or hi',
      },
      default: 'en',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    refreshSessions: {
      type: [refreshSessionSchema],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.password;
        delete ret.refreshSessions;
        return ret;
      },
    },
  }
);

userSchema.index({ email: 1 }, { unique: true, name: 'unique_email_idx' });
userSchema.index({ phone: 1 }, { unique: true, name: 'unique_phone_idx' });
userSchema.index({ role: 1, 'location.state': 1 }, { name: 'role_state_idx' });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (err) {
    return next(err);
  }
});

userSchema.methods.comparePassword = async function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export const MAX_REFRESH_SESSIONS = 5;

export const User = mongoose.models.User || mongoose.model('User', userSchema);
