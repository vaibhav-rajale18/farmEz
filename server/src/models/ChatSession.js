import mongoose from 'mongoose';
import { LANGUAGES } from '../constants/errorCodes.js';

const chatSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      default: 'New Krishi Chat',
      maxlength: 120,
    },
    language: {
      type: String,
      enum: LANGUAGES,
      default: 'en',
    },
    cropContext: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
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

chatSessionSchema.index({ user: 1, lastMessageAt: -1 }, { name: 'chat_session_user_recent_idx' });

export const ChatSession =
  mongoose.models.ChatSession || mongoose.model('ChatSession', chatSessionSchema);
