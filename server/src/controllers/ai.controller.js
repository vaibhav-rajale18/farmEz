import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../middleware/errorHandler.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { ChatSession } from '../models/ChatSession.js';
import { generateKrishiReply, getAiStatus } from '../services/aiService.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const deriveTitle = (text) => {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Krishi Chat';
  return cleaned.length > 52 ? `${cleaned.slice(0, 49)}...` : cleaned;
};

const requireOwnedSession = async (sessionId, userId) => {
  const session = await ChatSession.findById(sessionId);
  if (!session) {
    throw new ApiError(404, 'Chat session not found', ERROR_CODES.NOT_FOUND);
  }
  if (session.user.toString() !== userId.toString()) {
    throw new ApiError(
      403,
      'You do not have permission to access this chat session',
      ERROR_CODES.FORBIDDEN
    );
  }
  return session;
};

export const getStatus = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    data: getAiStatus(),
  });
});

export const listSessions = asyncHandler(async (req, res) => {
  const sessions = await ChatSession.find({ user: req.user._id })
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({
    success: true,
    data: {
      sessions: sessions.map(({ _id, ...rest }) => ({
        id: _id.toString(),
        ...rest,
      })),
    },
  });
});

export const createSession = asyncHandler(async (req, res) => {
  const { title, language, cropContext } = req.body;

  const session = await ChatSession.create({
    user: req.user._id,
    title: title || 'New Krishi Chat',
    language: language || req.user.preferredLanguage || 'en',
    cropContext: cropContext || '',
    lastMessageAt: new Date(),
  });

  res.status(201).json({
    success: true,
    data: {
      session: session.toJSON(),
    },
  });
});

export const getSessionWithMessages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { page, limit } = req.query;

  const session = await requireOwnedSession(id, req.user._id);
  const skip = (page - 1) * limit;

  const [messages, total] = await Promise.all([
    ChatMessage.find({ session: session._id })
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ChatMessage.countDocuments({ session: session._id }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      session: session.toJSON(),
      messages: messages.map(({ _id, ...rest }) => ({
        id: _id.toString(),
        ...rest,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const updateSession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const session = await requireOwnedSession(id, req.user._id);

  if (req.body.title !== undefined) session.title = req.body.title;
  if (req.body.language !== undefined) session.language = req.body.language;
  if (req.body.cropContext !== undefined) session.cropContext = req.body.cropContext;

  await session.save();

  res.status(200).json({
    success: true,
    data: {
      session: session.toJSON(),
    },
  });
});

export const deleteSession = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const session = await requireOwnedSession(id, req.user._id);

  await Promise.all([
    ChatMessage.deleteMany({ session: session._id }),
    ChatSession.deleteOne({ _id: session._id }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      message: 'Chat session deleted',
      id: session._id.toString(),
    },
  });
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { content, language, cropContext } = req.body;

  const session = await requireOwnedSession(id, req.user._id);

  const effectiveLang = language || session.language || req.user.preferredLanguage || 'en';
  const effectiveCrop =
    cropContext !== undefined ? cropContext : session.cropContext || '';

  const recentHistory = await ChatMessage.find({ session: session._id })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  recentHistory.reverse();

  const userMessage = await ChatMessage.create({
    session: session._id,
    user: req.user._id,
    role: 'user',
    content,
    mode: 'mock',
  });

  const aiResult = await generateKrishiReply({
    message: content,
    history: [...recentHistory, { role: 'user', content }],
    language: effectiveLang,
    cropContext: effectiveCrop,
    userProfile: {
      location: req.user.location,
      landSizeAcres: req.user.landSizeAcres,
      role: req.user.role,
    },
  });

  const assistantMessage = await ChatMessage.create({
    session: session._id,
    user: req.user._id,
    role: 'assistant',
    content: aiResult.reply,
    mode: aiResult.mode,
    provider: aiResult.provider,
    sources: aiResult.sources,
    suggestedFollowUps: aiResult.suggestedFollowUps,
  });

  if (session.title === 'New Krishi Chat' && recentHistory.length === 0) {
    session.title = deriveTitle(content);
  }
  session.language = effectiveLang;
  session.cropContext = effectiveCrop;
  session.lastMessageAt = new Date();
  await session.save();

  res.status(201).json({
    success: true,
    data: {
      session: session.toJSON(),
      userMessage: userMessage.toJSON(),
      assistantMessage: assistantMessage.toJSON(),
    },
  });
});

export const setMessageFeedback = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { feedback } = req.body;

  const message = await ChatMessage.findById(id);
  if (!message) {
    throw new ApiError(404, 'Message not found', ERROR_CODES.NOT_FOUND);
  }

  if (message.user.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      'You do not have permission to rate this message',
      ERROR_CODES.FORBIDDEN
    );
  }

  if (message.role !== 'assistant') {
    throw new ApiError(
      400,
      'Feedback can only be submitted on assistant messages',
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  message.feedback = feedback;
  await message.save();

  res.status(200).json({
    success: true,
    data: {
      message: message.toJSON(),
    },
  });
});
