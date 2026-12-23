import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Send,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { SafeMarkdown } from '../components/assistant/SafeMarkdown.jsx';
import {
  Badge,
  Button,
  Modal,
  Select,
  Skeleton,
} from '../components/ui/index.js';
import { aiApi } from '../services/aiApi.js';
import { useAuthStore } from '../store/authStore.js';

const LANG_BUTTONS = [
  { code: 'en', label: 'EN' },
  { code: 'mr', label: 'मराठी' },
  { code: 'hi', label: 'हिन्दी' },
];

const CROP_OPTIONS = [
  { value: '', label: 'All Crops' },
  { value: 'Soybean', label: 'Soybean' },
  { value: 'Onion', label: 'Onion' },
  { value: 'Cotton', label: 'Cotton' },
  { value: 'Wheat', label: 'Wheat' },
  { value: 'Grapes', label: 'Grapes' },
  { value: 'Sugarcane', label: 'Sugarcane' },
];

const STARTER_PROMPTS = {
  en: [
    'Onion leaf curl treatment',
    'Soybean sowing fertilizer dose',
    'Best time to sell wheat',
    'Organic soil health practices for Maharashtra',
  ],
  mr: [
    'कांदा पानगुंडाळ रोग उपाय',
    'सोयाबीन पेरणी खत मात्रा',
    'गहू विकण्याची योग्य वेळ',
    'सेंद्रिय शेतीसाठी गांडूळखत वापर',
  ],
  hi: [
    'प्याज पत्ती मरोड़ रोग उपचार',
    'सोयाबीन बुवाई में खाद की मात्रा',
    'गेहूं बेचने का सही समय',
    'जैविक मिट्टी स्वास्थ्य के उपाय',
  ],
};

export function AssistantPage() {
  const user = useAuthStore((s) => s.user);

  const [aiStatus, setAiStatus] = useState({ mode: 'mock', provider: 'farmez-krishi-local' });
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [language, setLanguage] = useState(user?.preferredLanguage || 'en');
  const [cropContext, setCropContext] = useState('');

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [composerText, setComposerText] = useState('');
  const [error, setError] = useState('');

  // Rename & delete state
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const threadEndRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([aiApi.getStatus(), aiApi.listSessions()])
      .then(([statusRes, listRes]) => {
        if (!active) return;
        setAiStatus(statusRes.data);
        const list = listRes.data.sessions || [];
        setSessions(list);
        if (list.length > 0) {
          setActiveSessionId(list[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to initialize Krishi Assistant.');
      })
      .finally(() => {
        if (active) setLoadingSessions(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeSessionId) {
      setMessages([]);
      return;
    }

    let active = true;
    setLoadingMessages(true);
    setError('');
    aiApi
      .getSession(activeSessionId)
      .then((res) => {
        if (!active) return;
        setMessages(res.data.messages || []);
        setLanguage(res.data.session.language || user?.preferredLanguage || 'en');
        setCropContext(res.data.session.cropContext || '');
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load chat messages.');
      })
      .finally(() => {
        if (active) setLoadingMessages(false);
      });

    return () => {
      active = false;
    };
  }, [activeSessionId, user?.preferredLanguage]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const handleNewChat = async () => {
    setError('');
    try {
      const res = await aiApi.createSession({ language, cropContext });
      const created = res.data.session;
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      setMessages([]);
      setMobileDrawerOpen(false);
    } catch (err) {
      setError(err.message || 'Could not start a new chat.');
    }
  };

  const handleLanguageChange = async (nextLang) => {
    setLanguage(nextLang);
    if (activeSessionId) {
      try {
        const res = await aiApi.updateSession(activeSessionId, { language: nextLang });
        setSessions((prev) =>
          prev.map((s) => (s.id === activeSessionId ? res.data.session : s))
        );
      } catch {
        // Non-blocking preference sync
      }
    }
  };

  const handleCropChange = async (nextCrop) => {
    setCropContext(nextCrop);
    if (activeSessionId) {
      try {
        const res = await aiApi.updateSession(activeSessionId, { cropContext: nextCrop });
        setSessions((prev) =>
          prev.map((s) => (s.id === activeSessionId ? res.data.session : s))
        );
      } catch {
        // Non-blocking preference sync
      }
    }
  };

  const handleSend = async (rawText) => {
    const content = String(rawText ?? composerText).trim();
    if (!content || sending) return;

    setError('');
    setComposerText('');
    setSending(true);

    try {
      let targetSessionId = activeSessionId;
      if (!targetSessionId) {
        const createRes = await aiApi.createSession({ language, cropContext });
        const created = createRes.data.session;
        setSessions((prev) => [created, ...prev]);
        setActiveSessionId(created.id);
        targetSessionId = created.id;
      }

      const res = await aiApi.sendMessage(targetSessionId, {
        content,
        language,
        cropContext,
      });

      const { session: updatedSession, userMessage, assistantMessage } = res.data;
      setMessages((prev) => [...prev, userMessage, assistantMessage]);
      setSessions((prev) => {
        const rest = prev.filter((s) => s.id !== updatedSession.id);
        return [updatedSession, ...rest];
      });
    } catch (err) {
      setError(err.message || 'Unable to get a reply. Please try again.');
      setComposerText(content);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = async (msg) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleFeedback = async (msg, nextValue) => {
    const desired = msg.feedback === nextValue ? null : nextValue;
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, feedback: desired } : m))
    );
    try {
      await aiApi.setFeedback(msg.id, desired);
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, feedback: msg.feedback } : m))
      );
    }
  };

  const handleRenameSubmit = async (sessionId) => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    try {
      const res = await aiApi.updateSession(sessionId, { title: trimmed });
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? res.data.session : s))
      );
    } catch (err) {
      setError(err.message || 'Could not rename chat.');
    } finally {
      setRenamingId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await aiApi.deleteSession(deleteTarget.id);
      const remaining = sessions.filter((s) => s.id !== deleteTarget.id);
      setSessions(remaining);
      if (activeSessionId === deleteTarget.id) {
        setActiveSessionId(remaining[0]?.id || null);
      }
    } catch (err) {
      setError(err.message || 'Could not delete chat.');
    } finally {
      setDeleteTarget(null);
    }
  };

  const sessionListContent = (
    <div className="flex h-full flex-col">
      <div className="p-3 border-b border-stone-200">
        <Button
          fullWidth
          size="sm"
          leftIcon={MessageSquarePlus}
          onClick={handleNewChat}
        >
          New Chat
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {loadingSessions ? (
          <div className="space-y-2 p-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-4/5" />
          </div>
        ) : sessions.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-stone-500">
            No conversations yet. Start a new chat to ask about crops, pests, or prices.
          </p>
        ) : (
          sessions.map((s) => {
            const isActive = s.id === activeSessionId;
            const isRenaming = renamingId === s.id;

            return (
              <div
                key={s.id}
                className={[
                  'group flex items-center gap-1 rounded-xl px-2.5 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-forest-100/80 text-forest-950 font-semibold'
                    : 'text-stone-700 hover:bg-stone-100',
                ].join(' ')}
              >
                {isRenaming ? (
                  <input
                    autoFocus
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onBlur={() => handleRenameSubmit(s.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleRenameSubmit(s.id);
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    className="w-full rounded-md border border-forest-400 bg-white px-2 py-0.5 text-xs font-medium text-stone-900"
                  />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveSessionId(s.id);
                        setMobileDrawerOpen(false);
                      }}
                      className="min-w-0 flex-1 text-left truncate text-xs sm:text-sm"
                    >
                      {s.title}
                    </button>
                    <button
                      type="button"
                      aria-label="Rename chat"
                      onClick={(e) => {
                        e.stopPropagation();
                        setRenamingId(s.id);
                        setRenameValue(s.title);
                      }}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-1 text-stone-400 hover:text-forest-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete chat"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(s);
                      }}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 rounded p-1 text-stone-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  const starters = STARTER_PROMPTS[language] || STARTER_PROMPTS.en;
  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="flex h-[calc(100vh-8.5rem)] lg:h-[calc(100vh-6.5rem)] min-h-[520px] rounded-2xl border border-stone-200 bg-white shadow-soft overflow-hidden">
      {/* Desktop Session Sidebar */}
      {sidebarOpen ? (
        <aside className="hidden md:flex md:w-64 lg:w-72 flex-col border-r border-stone-200 bg-stone-50/70 shrink-0">
          {sessionListContent}
        </aside>
      ) : null}

      {/* Mobile Session Drawer */}
      {mobileDrawerOpen ? (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-stone-50 shadow-elevated flex flex-col">
            <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
              <span className="text-sm font-bold text-stone-900">Chat History</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="rounded-lg p-1 text-stone-500 hover:bg-stone-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{sessionListContent}</div>
          </aside>
        </div>
      ) : null}

      {/* Main Chat Pane */}
      <div className="flex flex-1 flex-col min-w-0 bg-white">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3 bg-white">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle sidebar"
              className="hidden md:inline-flex rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
            >
              {sidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open chat history"
              className="md:hidden inline-flex rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-forest-800 text-harvest-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h1 className="text-sm font-extrabold text-stone-900 leading-tight">
                  Krishi AI Assistant
                </h1>
                <div className="flex items-center gap-1.5">
                  <Badge
                    variant={aiStatus.mode === 'live' ? 'success' : 'warning'}
                    dot
                    className="text-[10px] py-0 px-2"
                  >
                    {aiStatus.mode === 'live' ? 'Live AI' : 'Demo AI'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block w-36">
              <Select
                aria-label="Crop context"
                value={cropContext}
                onChange={(e) => handleCropChange(e.target.value)}
                options={CROP_OPTIONS}
                className="py-1.5 text-xs rounded-lg"
              />
            </div>

            <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
              {LANG_BUTTONS.map((btn) => (
                <button
                  key={btn.code}
                  type="button"
                  onClick={() => handleLanguageChange(btn.code)}
                  className={[
                    'rounded-md px-2 py-1 text-xs font-semibold transition-colors',
                    language === btn.code
                      ? 'bg-forest-800 text-white shadow-sm'
                      : 'text-stone-600 hover:text-stone-900',
                  ].join(' ')}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5 bg-stone-50/40">
          {error ? (
            <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}

          {loadingMessages ? (
            <div className="space-y-4 max-w-2xl mx-auto">
              <Skeleton className="h-16 w-2/3 ml-auto rounded-2xl" />
              <Skeleton className="h-28 w-4/5 rounded-2xl" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-xl mx-auto py-8 space-y-5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-100 text-forest-800 ring-1 ring-forest-200">
                <Sparkles className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-extrabold text-stone-900">
                  Ask FarmEZ Krishi Assistant
                </h2>
                <p className="text-sm text-stone-500">
                  Tailored advice for{' '}
                  <strong className="text-stone-700">
                    {user?.location?.district}, {user?.location?.state}
                  </strong>
                  {user?.landSizeAcres ? ` (${user.landSizeAcres} acres)` : ''} in English,
                  मराठी, or हिन्दी.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full pt-2">
                {starters.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-left text-xs font-semibold text-stone-700 shadow-sm transition-all hover:border-forest-300 hover:bg-forest-50 hover:text-forest-900"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';

                if (isUser) {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-forest-800 px-4 py-3 text-sm text-white shadow-sm whitespace-pre-wrap leading-relaxed">
                        {msg.content}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-harvest-100 text-harvest-800 border border-harvest-200 mt-0.5">
                      <Sparkles className="h-4 w-4" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="rounded-2xl rounded-tl-md border border-stone-200 bg-white px-4 py-3.5 shadow-sm">
                        <SafeMarkdown content={msg.content} />

                        {msg.sources?.length > 0 ? (
                          <p className="mt-3 border-t border-stone-100 pt-2 text-[11px] text-stone-400">
                            Sources: {msg.sources.join(' · ')}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pl-1">
                        <button
                          type="button"
                          onClick={() => handleCopy(msg)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-stone-500 hover:bg-stone-200/70 hover:text-stone-800"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          aria-label="Helpful"
                          onClick={() => handleFeedback(msg, 'up')}
                          className={[
                            'rounded-lg p-1.5 transition-colors',
                            msg.feedback === 'up'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'text-stone-400 hover:bg-stone-200/70 hover:text-stone-700',
                          ].join(' ')}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          aria-label="Not helpful"
                          onClick={() => handleFeedback(msg, 'down')}
                          className={[
                            'rounded-lg p-1.5 transition-colors',
                            msg.feedback === 'down'
                              ? 'bg-red-100 text-red-700'
                              : 'text-stone-400 hover:bg-stone-200/70 hover:text-stone-700',
                          ].join(' ')}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" />
                        </button>

                        <span className="ml-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                          {msg.mode === 'live' ? 'Live AI' : 'Demo AI'}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {sending ? (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-harvest-100 text-harvest-800 border border-harvest-200">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                  </div>
                  <div className="w-64 rounded-2xl border border-stone-200 bg-white p-4 space-y-2 shadow-sm">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-2/3" />
                  </div>
                </div>
              ) : null}

              {!sending && lastAssistant?.suggestedFollowUps?.length > 0 ? (
                <div className="flex flex-wrap gap-2 pl-10 pt-1">
                  {lastAssistant.suggestedFollowUps.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSend(chip)}
                      className="rounded-full border border-forest-200 bg-forest-50 px-3 py-1 text-xs font-semibold text-forest-800 transition-colors hover:bg-forest-100"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              ) : null}

              <div ref={threadEndRef} />
            </div>
          )}
        </div>

        {/* Sticky Bottom Composer */}
        <div className="border-t border-stone-200 bg-white p-3 sm:p-4">
          <div className="max-w-3xl mx-auto flex items-end gap-2">
            <textarea
              rows={1}
              value={composerText}
              disabled={sending}
              onChange={(e) => setComposerText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                language === 'mr'
                  ? 'पीक, रोग, खत किंवा बाजारभावाबद्दल विचारा...'
                  : language === 'hi'
                    ? 'फसल, रोग, खाद या मंडी भाव के बारे में पूछें...'
                    : 'Ask about crop diseases, fertilizers, soil health, or selling tips...'
              }
              className="flex-1 resize-none rounded-xl border border-stone-300 bg-stone-50/70 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:bg-white focus:ring-2 focus:ring-forest-600/20 disabled:opacity-60 max-h-32"
            />
            <Button
              loading={sending}
              disabled={!composerText.trim() || sending}
              onClick={() => handleSend()}
              leftIcon={Send}
              className="shrink-0"
            >
              Send
            </Button>
          </div>
          <p className="mt-1.5 text-center text-[11px] text-stone-400">
            Enter to send · Shift+Enter for new line · Always verify chemical doses with local Krishi officer
          </p>
        </div>
      </div>

      {/* Delete confirmation modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete conversation?"
        description="This permanently removes the chat and all its messages."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          Delete <strong>{deleteTarget?.title}</strong>?
        </p>
      </Modal>
    </div>
  );
}
