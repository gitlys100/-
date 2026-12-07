import { useEffect, useRef, useState } from 'react';
import {
  ArrowUp,
  BookmarkPlus,
  Check,
  Menu,
  MessageSquarePlus,
  RotateCcw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  COUNSELOR_PERSONAS,
  EMOTION_OPTIONS,
  HERO_CLASSROOM_IMAGE,
} from '../data/sanctuaryData';
import {
  type ChatMessage,
  type ChatSession,
  type ChatStressProfileContext,
  type ComfortLetter,
  type CounselorPersona,
  type PersonaId,
} from '../types/counseling';
import { getCategoryMeta } from '../utils/stressMetrics';
import { ResilientImage } from './ResilientImage';

interface CounselingRoomProps {
  sessions: ChatSession[];
  activeSessionId: string;
  stressProfile: ChatStressProfileContext;
  onSelectSession: (id: string) => void;
  onCreateSession: (personaId: PersonaId, emotion?: string) => string;
  onUpdateSession: (id: string, updater: (prev: ChatSession) => ChatSession) => void;
  onDeleteSession: (id: string) => void;
  onSaveLetter: (letter: ComfortLetter) => void;
  onOpenLettersTab: () => void;
  onOpenAnalyticsTab: () => void;
  onClassifyMessage: (
    sessionId: string,
    messageId: string,
    text: string,
    emotion: string
  ) => void;
}

function formatKoreanDate(ts: number): string {
  const date = new Date(ts);
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${month}월 ${day}일 ${hours}:${minutes}`;
}

function renderFormattedParagraphs(text: string) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return blocks.map((block, blockIdx) => {
    const lines = block.split('\n');
    return (
      <p key={blockIdx} className="leading-[1.85] text-[15px] text-[#232925] break-keep">
        {lines.map((line, lineIdx) => {
          const segments = line.split(/(\*\*[^*]+\*\*)/g);
          return (
            <span key={lineIdx}>
              {segments.map((seg, segIdx) => {
                if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
                  return (
                    <strong key={segIdx} className="font-semibold text-[#162820]">
                      {seg.slice(2, -2)}
                    </strong>
                  );
                }
                return <span key={segIdx}>{seg}</span>;
              })}
              {lineIdx < lines.length - 1 && <br />}
            </span>
          );
        })}
      </p>
    );
  });
}

export function CounselingRoom({
  sessions,
  activeSessionId,
  stressProfile,
  onSelectSession,
  onCreateSession,
  onUpdateSession,
  onDeleteSession,
  onSaveLetter,
  onOpenLettersTab,
  onOpenAnalyticsTab,
  onClassifyMessage,
}: CounselingRoomProps) {
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? sessions[0];
  const persona: CounselorPersona =
    COUNSELOR_PERSONAS.find((p) => p.id === activeSession?.personaId) ?? COUNSELOR_PERSONAS[0];

  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [summaryNotice, setSummaryNotice] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [mobileRailOpen, setMobileRailOpen] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const scrollAnchorRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession?.messages.length, isStreaming]);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 160)}px`;
  }, [input]);

  useEffect(() => {
    setSummaryNotice(null);
    setSummaryError(null);
  }, [activeSessionId]);

  const handleSelectPersona = (nextPersonaId: PersonaId) => {
    if (activeSession && activeSession.messages.length === 0) {
      onUpdateSession(activeSession.id, (prev) => ({
        ...prev,
        personaId: nextPersonaId,
        updatedAt: Date.now(),
      }));
    } else {
      onCreateSession(nextPersonaId, activeSession?.emotion ?? '');
    }
    setMobileRailOpen(false);
  };

  const handleToggleEmotion = (emotionLabel: string) => {
    if (!activeSession) return;
    onUpdateSession(activeSession.id, (prev) => ({
      ...prev,
      emotion: prev.emotion === emotionLabel ? '' : emotionLabel,
      updatedAt: Date.now(),
    }));
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || !activeSession || isStreaming) return;

    const sessionId = activeSession.id;
    const priorHistory = activeSession.messages
      .filter((m) => !m.isError && m.text.trim().length > 0)
      .map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: Date.now(),
    };

    const assistantMsgId = `m_${Date.now() + 1}`;
    const placeholderAssistantMsg: ChatMessage = {
      id: assistantMsgId,
      role: 'model',
      text: '',
      createdAt: Date.now() + 1,
    };

    const isFirstMessage = activeSession.messages.length === 0;
    const autoTitle = isFirstMessage
      ? trimmed.length > 22
        ? `${trimmed.slice(0, 22)}...`
        : trimmed
      : activeSession.title;

    onUpdateSession(sessionId, (prev) => ({
      ...prev,
      title: autoTitle,
      messages: [...prev.messages, userMsg, placeholderAssistantMsg],
      updatedAt: Date.now(),
    }));

    // Classify the teacher's message asynchronously in the background
    onClassifyMessage(sessionId, userMsg.id, trimmed, activeSession.emotion);

    setInput('');
    setIsStreaming(true);
    setSummaryNotice(null);
    setSummaryError(null);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          personaId: activeSession.personaId,
          emotion: activeSession.emotion,
          history: priorHistory,
          message: trimmed,
          stressProfile,
        }),
      });

      if (!response.ok || !response.body) {
        let errText = '상담 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // keep default
        }
        onUpdateSession(sessionId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId ? { ...m, text: errText, isError: true } : m
          ),
        }));
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const rawEvent of events) {
          const line = rawEvent
            .split('\n')
            .find((l) => l.startsWith('data: '));
          if (!line) continue;

          try {
            const payload = JSON.parse(line.slice(6)) as {
              text?: string;
              done?: boolean;
              error?: string;
            };

            if (payload.error) {
              onUpdateSession(sessionId, (prev) => ({
                ...prev,
                messages: prev.messages.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, text: payload.error || '오류가 발생했습니다.', isError: true }
                    : m
                ),
              }));
              return;
            }

            if (payload.text) {
              accumulated += payload.text;
              const currentSnapshot = accumulated;
              onUpdateSession(sessionId, (prev) => ({
                ...prev,
                updatedAt: Date.now(),
                messages: prev.messages.map((m) =>
                  m.id === assistantMsgId ? { ...m, text: currentSnapshot } : m
                ),
              }));
            }
          } catch {
            // ignore partial JSON chunks
          }
        }
      }

      if (!accumulated.trim()) {
        onUpdateSession(sessionId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: '응답이 비어 있습니다. 다시 한 번 말씀해 주시겠어요?',
                  isError: true,
                }
              : m
          ),
        }));
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        onUpdateSession(sessionId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId && !m.text.trim()
              ? { ...m, text: '응답을 잠시 멈추었습니다.' }
              : m
          ),
        }));
      } else {
        onUpdateSession(sessionId, (prev) => ({
          ...prev,
          messages: prev.messages.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  text: '네트워크 연결이 끊어졌습니다. 잠시 후 다시 시도해 주세요.',
                  isError: true,
                }
              : m
          ),
        }));
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const handleRetryLast = () => {
    if (!activeSession || isStreaming) return;
    const lastUserMsg = [...activeSession.messages].reverse().find((m) => m.role === 'user');
    if (!lastUserMsg) return;

    // Remove the trailing failed model message and resend
    const trimmedMessages = activeSession.messages.slice(0, -2);
    onUpdateSession(activeSession.id, (prev) => ({
      ...prev,
      messages: trimmedMessages,
    }));

    setTimeout(() => {
      void sendMessage(lastUserMsg.text);
    }, 50);
  };

  const handleArchiveSession = async () => {
    if (!activeSession || activeSession.messages.length < 2 || isSummarizing) return;

    setIsSummarizing(true);
    setSummaryError(null);
    setSummaryNotice(null);

    try {
      const validMessages = activeSession.messages
        .filter((m) => !m.isError && m.text.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/session-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personaName: `${persona.name} (${persona.title})`,
          messages: validMessages,
        }),
      });

      const data = (await res.json()) as {
        title?: string;
        summary?: string;
        keepsakeSentence?: string;
        error?: string;
      };

      if (!res.ok || data.error) {
        setSummaryError(data.error || '대화를 갈무리하는 중 문제가 생겼습니다.');
        return;
      }

      const letterId = `session_letter_${Date.now()}`;
      const newLetter: ComfortLetter = {
        id: letterId,
        source: 'session',
        title: data.title || activeSession.title,
        salutation: '오늘의 대화를 마친 선생님께',
        bodyParagraphs: [data.summary || '오늘 꺼내놓은 마음이 조금이나마 가벼워졌기를 바랍니다.'],
        closingLine: '오늘도 교실을 지키느라 정말 애쓰셨습니다.',
        keepsakeSentence: data.keepsakeSentence,
        personaName: `${persona.name} · ${persona.title}`,
        createdAt: Date.now(),
      };

      onSaveLetter(newLetter);
      onUpdateSession(activeSession.id, (prev) => ({
        ...prev,
        title: data.title || prev.title,
        summarizedLetterId: letterId,
      }));
      setSummaryNotice('오늘의 대화를 마음 편지함에 갈무리했습니다.');
    } catch {
      setSummaryError('갈무리 요청 중 연결이 원활하지 않았습니다.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const railContent = (
    <div className="flex h-full flex-col bg-[#F6F7F5]">
      <div className="border-b border-[#E3E7E1] px-5 py-5">
        <p className="text-xs font-medium tracking-wide text-[#5B665E]">함께 앉아줄 상담사</p>
        <div className="mt-3 space-y-1.5">
          {COUNSELOR_PERSONAS.map((item) => {
            const isSelected = persona.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPersona(item.id)}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] ${
                  isSelected
                    ? 'bg-white text-[#1A2620] shadow-[0_1px_2px_rgba(20,36,28,0.06)] ring-1 ring-[#D8E0D9]'
                    : 'text-[#3C4640] hover:bg-white/70'
                }`}
              >
                <ResilientImage
                  src={item.imageSrc}
                  alt={`${item.name} ${item.botanicalLabel} 문양`}
                  fallbackLabel={item.name}
                  className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-[#E5EAE4]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-serif text-[15px] font-bold text-[#1D2621]">
                      {item.name}
                    </span>
                    <span className="truncate text-xs text-[#637067]">{item.title}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#6E7A72]">{item.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-1 flex-col overflow-hidden px-5 py-5">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium tracking-wide text-[#5B665E]">지난 상담 기록</p>
          <button
            type="button"
            onClick={() => {
              onCreateSession(persona.id);
              setMobileRailOpen(false);
            }}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#1E4D3B] transition-colors hover:bg-[#1E4D3B]/8 whitespace-nowrap shrink-0"
          >
            <MessageSquarePlus className="h-3.5 w-3.5" />
            새 대화
          </button>
        </div>

        <div className="sanctuary-scroll mt-3 flex-1 space-y-1 overflow-y-auto pr-1">
          {sessions.map((s) => {
            const sPersona =
              COUNSELOR_PERSONAS.find((p) => p.id === s.personaId) ?? COUNSELOR_PERSONAS[0];
            const isCurrent = s.id === activeSession?.id;
            const turnCount = s.messages.filter((m) => m.role === 'user').length;
            return (
              <div
                key={s.id}
                className={`group flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors ${
                  isCurrent ? 'bg-[#E9EFEA] text-[#1A2620]' : 'hover:bg-white/75 text-[#3F4943]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectSession(s.id);
                    setMobileRailOpen(false);
                  }}
                  className="min-w-0 flex-1 text-left focus-visible:outline-none"
                >
                  <p className="truncate text-sm font-medium text-[#1F2723]">{s.title}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6A766E] tabular-nums">
                    <span>{sPersona.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{turnCount > 0 ? `대화 ${turnCount}회` : '시작 전'}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatKoreanDate(s.updatedAt)}</span>
                  </p>
                </button>
                {sessions.length > 1 && (
                  <button
                    type="button"
                    aria-label={`${s.title} 기록 삭제`}
                    onClick={() => onDeleteSession(s.id)}
                    className="ml-2 rounded-md p-1.5 text-[#7A857E] opacity-0 transition-opacity hover:bg-white hover:text-[#9A3412] group-hover:opacity-100 focus-visible:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const hasMessages = (activeSession?.messages.length ?? 0) > 0;

  return (
    <div className="mx-auto flex h-[calc(100dvh-106px)] w-full max-w-[1440px] overflow-hidden md:h-[calc(100dvh-65px)]">
      {/* Desktop Left Sanctuary Rail */}
      <aside className="hidden w-80 shrink-0 border-r border-[#E3E7E1] lg:block">
        {railContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileRailOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#18211C]/35 backdrop-blur-[1px]"
            onClick={() => setMobileRailOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-[#F6F7F5] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E3E7E1] px-5 py-3.5">
              <span className="font-serif text-base font-bold text-[#1D2621]">상담사 · 기록</span>
              <button
                type="button"
                aria-label="목록 닫기"
                onClick={() => setMobileRailOpen(false)}
                className="rounded-lg p-2 text-[#4A554E] hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-hidden">{railContent}</div>
          </div>
        </div>
      )}

      {/* Main Counseling Manuscript Surface */}
      <section className="flex min-w-0 flex-1 flex-col bg-white">
        {/* Session Sub-Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EAECE8] px-5 py-3.5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3.5">
            <button
              type="button"
              aria-label="상담사 및 기록 열기"
              onClick={() => setMobileRailOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E6E0] text-[#354039] hover:bg-[#F6F7F5] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <ResilientImage
              src={persona.imageSrc}
              alt={`${persona.name} 문양`}
              fallbackLabel={persona.name}
              className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-[#E5EAE4]"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-base font-bold text-[#1D2621] whitespace-nowrap">
                  {persona.name}
                </h1>
                <span className="text-xs text-[#647068] whitespace-nowrap" aria-hidden="true">
                  ·
                </span>
                <span className="truncate text-xs text-[#59655D]">{persona.title}</span>
              </div>
              <p className="truncate text-xs text-[#737F77]">{persona.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {stressProfile.enabled && (
              <button
                type="button"
                onClick={onOpenAnalyticsTab}
                className="hidden text-xs text-[#55665B] underline decoration-[#C5D1C8] underline-offset-4 transition-colors hover:text-[#1E4D3B] sm:inline whitespace-nowrap shrink-0"
              >
                맞춤 분석 반영 중
              </button>
            )}
            {hasMessages && (
              <button
                type="button"
                disabled={isSummarizing || isStreaming}
                onClick={() => void handleArchiveSession()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D7DFD8] bg-[#F7F9F7] px-3.5 py-2 text-xs font-medium text-[#1E4D3B] transition-colors hover:bg-[#EDF3EE] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <BookmarkPlus className="h-3.5 w-3.5" />
                {isSummarizing ? '갈무리하는 중...' : '오늘의 대화 갈무리'}
              </button>
            )}
          </div>
        </div>

        {/* Emotion Check-In Strip */}
        <div className="flex items-center gap-3 overflow-x-auto border-b border-[#F0F2EE] bg-[#FAFBFA] px-5 py-2.5 sm:px-8">
          <span className="text-xs text-[#647068] whitespace-nowrap shrink-0">지금 마음의 결</span>
          <div className="flex items-center gap-1.5">
            {EMOTION_OPTIONS.map((emotionLabel) => {
              const selected = activeSession?.emotion === emotionLabel;
              return (
                <button
                  key={emotionLabel}
                  type="button"
                  onClick={() => handleToggleEmotion(emotionLabel)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1E4D3B] ${
                    selected
                      ? 'bg-[#1E4D3B] text-white'
                      : 'bg-white text-[#4E5A52] ring-1 ring-[#E2E6E0] hover:bg-[#EFF4F0] hover:text-[#1E4D3B]'
                  }`}
                >
                  {emotionLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Archive Notice / Error Banner */}
        {(summaryNotice || summaryError) && (
          <div
            className={`flex items-center justify-between gap-4 border-b px-5 py-2.5 text-xs sm:px-8 ${
              summaryError
                ? 'border-[#F1DDD8] bg-[#FDF6F4] text-[#8E3524]'
                : 'border-[#DCE7DF] bg-[#F1F6F2] text-[#1E4D3B]'
            }`}
          >
            <div className="flex items-center gap-2">
              {!summaryError && <Check className="h-3.5 w-3.5 shrink-0" />}
              <span>{summaryError || summaryNotice}</span>
            </div>
            {summaryNotice && (
              <button
                type="button"
                onClick={onOpenLettersTab}
                className="font-medium underline underline-offset-4 hover:text-[#15382A] whitespace-nowrap shrink-0"
              >
                마음 편지함 보기
              </button>
            )}
          </div>
        )}

        {/* Scrollable Dialogue Area */}
        <div className="sanctuary-scroll flex-1 overflow-y-auto px-5 py-8 sm:px-10">
          <div className="mx-auto w-full max-w-3xl">
            {!hasMessages ? (
              <div className="space-y-8">
                {/* Editorial Sanctuary Welcome Split */}
                <div className="grid items-stretch gap-6 border-b border-[#EAECE8] pb-8 md:grid-cols-12">
                  <div className="flex flex-col justify-between md:col-span-7">
                    <div>
                      <p className="text-xs text-[#647068]">
                        방과 후 빈 교실처럼 · 조용히 머무는 곳
                      </p>
                      <h2 className="mt-2.5 font-serif text-2xl leading-[1.4] font-bold text-[#1A241E] text-balance sm:text-[28px]">
                        오늘 하루도 교실을 지키느라
                        <br />
                        정말 애쓰셨습니다, 선생님.
                      </h2>
                      <p className="mt-4 text-[15px] leading-[1.8] text-[#455049] break-keep">
                        {persona.openingGreeting}
                      </p>
                    </div>
                    <p className="mt-5 text-xs text-[#737F77]">
                      선택한 상담사: {persona.name} · {persona.title}
                    </p>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-[#E6EAE4] md:col-span-5">
                    <ResilientImage
                      src={HERO_CLASSROOM_IMAGE}
                      alt="해 질 녘 노을이 드는 고요한 빈 교실 풍경"
                      fallbackLabel="해 질 녘 빈 교실"
                      className="h-48 w-full object-cover md:h-full"
                    />
                  </div>
                </div>

                {/* Starter Prompts */}
                <div>
                  <p className="text-xs font-medium text-[#5E6B62]">
                    무슨 말부터 꺼내야 할지 막막할 때, 아래 문장을 눌러 시작해 보세요
                  </p>
                  <div className="mt-3.5 grid gap-3 sm:grid-cols-2">
                    {persona.starterPrompts.map((promptText, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => void sendMessage(promptText)}
                        className="group flex flex-col justify-between rounded-xl border border-[#E4E8E2] bg-[#FAFBF9] p-4 text-left transition-all duration-150 hover:border-[#1E4D3B]/40 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B]"
                      >
                        <p className="text-sm leading-relaxed text-[#2C3530] break-keep group-hover:text-[#172820]">
                          “{promptText}”
                        </p>
                        <span className="mt-3 text-xs font-medium text-[#1E4D3B] opacity-75 group-hover:opacity-100">
                          이 이야기로 시작하기 →
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Quiet Opening Greeting Reference */}
                <div className="border-b border-[#EFF1ED] pb-6">
                  <div className="flex items-center gap-2 text-xs text-[#6B776F]">
                    <span className="font-serif font-bold text-[#1E4D3B]">{persona.name}</span>
                    <span aria-hidden="true">·</span>
                    <span>{persona.title}</span>
                  </div>
                  <p className="mt-2 max-w-2xl text-[15px] leading-[1.85] text-[#4B564F] break-keep">
                    {persona.openingGreeting}
                  </p>
                </div>

                {/* Conversation Turns */}
                {activeSession.messages.map((msg, idx) => {
                  const isUser = msg.role === 'user';
                  const isLastMessage = idx === activeSession.messages.length - 1;

                  if (isUser) {
                    const tagMeta = msg.stressTag
                      ? getCategoryMeta(msg.stressTag.primaryCategory)
                      : null;
                    return (
                      <div key={msg.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl bg-[#EEF3EF] px-5 py-3.5 text-[#1C2621] sm:max-w-[76%]">
                          <div className="space-y-2">{renderFormattedParagraphs(msg.text)}</div>
                          <p className="mt-2 flex flex-wrap items-center justify-end gap-1.5 text-right text-[11px] text-[#66746B] tabular-nums">
                            {tagMeta && (
                              <>
                                <span className="font-medium text-[#1E4D3B]">
                                  {tagMeta.shortLabel}
                                </span>
                                {msg.stressTag?.triggerKeyword && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{msg.stressTag.triggerKeyword}</span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                              </>
                            )}
                            <span>{formatKoreanDate(msg.createdAt)}</span>
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={msg.id} className="flex items-start gap-3.5">
                      <ResilientImage
                        src={persona.imageSrc}
                        alt={`${persona.name} 문양`}
                        fallbackLabel={persona.name}
                        className="mt-0.5 h-8 w-8 shrink-0 rounded-lg object-cover ring-1 ring-[#E6EAE4]"
                      />
                      <div className="min-w-0 flex-1 max-w-2xl">
                        <div className="flex items-center gap-2 text-xs text-[#68746C]">
                          <span className="font-serif font-bold text-[#1F2B24]">{persona.name}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatKoreanDate(msg.createdAt)}</span>
                        </div>

                        {msg.isError ? (
                          <div className="mt-2.5 rounded-xl border border-[#ECCFC8] bg-[#FDF6F4] p-4 text-sm text-[#8B3322]">
                            <p className="leading-relaxed">{msg.text}</p>
                            {isLastMessage && (
                              <button
                                type="button"
                                onClick={handleRetryLast}
                                className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1.5 text-xs font-medium text-[#8B3322] ring-1 ring-[#E4B8AE] hover:bg-[#FAF0ED]"
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                다시 보내기
                              </button>
                            )}
                          </div>
                        ) : msg.text ? (
                          <div className="mt-2 space-y-3.5">
                            {renderFormattedParagraphs(msg.text)}
                          </div>
                        ) : (
                          <div className="mt-2.5 flex items-center gap-2 text-sm text-[#6B776F]">
                            <span className="font-serif">선생님의 이야기를 천천히 듣고 있습니다...</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={scrollAnchorRef} className="h-4" />
              </div>
            )}
          </div>
        </div>

        {/* Composer */}
        <div className="border-t border-[#EAECE8] bg-white px-5 py-4 sm:px-10">
          <div className="mx-auto w-full max-w-3xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-end gap-3 rounded-2xl border border-[#D8DFD9] bg-[#FAFBF9] px-4 py-2.5 transition-colors focus-within:border-[#1E4D3B] focus-within:bg-white"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="지금 머릿속을 맴도는 이야기, 두서없이 적어주셔도 괜찮습니다..."
                disabled={isStreaming}
                aria-label="상담 메시지 입력"
                className="max-h-40 flex-1 resize-none bg-transparent py-1.5 text-[15px] leading-relaxed text-[#1E2521] placeholder:text-[#86918A] focus:outline-none disabled:opacity-60"
              />
              {isStreaming ? (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  aria-label="응답 멈추기"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#2D3831] px-4 text-xs font-medium text-white transition-colors hover:bg-[#1D2621] whitespace-nowrap shrink-0"
                >
                  <Square className="h-3 w-3 fill-current" />
                  멈춤
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="메시지 보내기"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#1E4D3B] px-4 text-xs font-medium text-white transition-colors hover:bg-[#163B2D] disabled:bg-[#CFD7D1] disabled:text-white/90 whitespace-nowrap shrink-0"
                >
                  <span>보내기</span>
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
              )}
            </form>
            <div className="mt-2 flex items-center justify-between text-[11px] text-[#7D8881]">
              <span>대화 기록은 서버에 저장되지 않고 이 브라우저에만 안전하게 보관됩니다.</span>
              <span className="hidden sm:inline">Enter 전송 · Shift + Enter 줄바꿈</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
