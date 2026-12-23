import mongoose from 'mongoose';

const chatMessageSchema = new mongoose.Schema(
  {
    session: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ChatSession',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 8000,
    },
    mode: {
      type: String,
      enum: ['mock', 'live'],
      default: 'mock',
    },
    provider: {
      type: String,
      default: '',
      maxlength: 120,
    },
    sources: {
      type: [String],
      default: [],
    },
    suggestedFollowUps: {
      type: [String],
      default: [],
    },
    feedback: {
      type: String,
      enum: ['up', 'down', null],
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

chatMessageSchema.index({ session: 1, createdAt: 1 }, { name: 'chat_msg_session_created_idx' });
chatMessageSchema.index({ user: 1, createdAt: -1 }, { name: 'chat_msg_user_created_idx' });

export const ChatMessage =
  mongoose.models.ChatMessage || mongoose.model('ChatMessage', chatMessageSchema);
