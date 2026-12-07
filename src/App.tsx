import { useEffect, useMemo, useState } from 'react';
import { BreathingSanctuary } from './components/BreathingSanctuary';
import { ComfortLettersArchive } from './components/ComfortLettersArchive';
import { CounselingRoom } from './components/CounselingRoom';
import { RestResources } from './components/RestResources';
import { StressAnalytics } from './components/StressAnalytics';
import {
  type ActiveTab,
  type ChatSession,
  type ComfortLetter,
  type MessageStressTag,
  type PersonaId,
  type StressAnalysisReport,
  type StressCategoryId,
} from './types/counseling';
import { buildChatStressProfile, computeStressMetrics } from './utils/stressMetrics';

const SESSIONS_STORAGE_KEY = 'teacher_comma_sessions_v1';
const LETTERS_STORAGE_KEY = 'teacher_comma_letters_v1';
const STRESS_REPORT_STORAGE_KEY = 'teacher_comma_stress_report_v1';
const PERSONALIZATION_STORAGE_KEY = 'teacher_comma_personalization_v1';

function createInitialSession(personaId: PersonaId = 'seoyun', emotion = ''): ChatSession {
  const now = Date.now();
  return {
    id: `session_${now}_${Math.random().toString(36).slice(2, 6)}`,
    personaId,
    title: '새로운 이야기',
    emotion,
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function loadStoredSessions(): ChatSession[] {
  try {
    const raw = window.localStorage.getItem(SESSIONS_STORAGE_KEY);
    if (!raw) return [createInitialSession()];
    const parsed = JSON.parse(raw) as ChatSession[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [createInitialSession()];
}

function loadStoredLetters(): ComfortLetter[] {
  try {
    const raw = window.localStorage.getItem(LETTERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ComfortLetter[];
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function loadStoredReport(): StressAnalysisReport | null {
  try {
    const raw = window.localStorage.getItem(STRESS_REPORT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StressAnalysisReport;
  } catch {
    return null;
  }
}

function loadPersonalizationEnabled(): boolean {
  try {
    const raw = window.localStorage.getItem(PERSONALIZATION_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'counseling', label: '상담실' },
  { id: 'analytics', label: '데이터 분석' },
  { id: 'breathing', label: '오늘의 호흡' },
  { id: 'letters', label: '마음 편지함' },
  { id: 'resources', label: '잠시 쉬어가기' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('counseling');
  const [sessions, setSessions] = useState<ChatSession[]>(loadStoredSessions);
  const [activeSessionId, setActiveSessionId] = useState<string>(() => loadStoredSessions()[0].id);
  const [letters, setLetters] = useState<ComfortLetter[]>(loadStoredLetters);
  const [stressReport, setStressReport] = useState<StressAnalysisReport | null>(loadStoredReport);
  const [personalizationEnabled, setPersonalizationEnabled] = useState<boolean>(
    loadPersonalizationEnabled
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // ignore storage quota errors
    }
  }, [sessions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LETTERS_STORAGE_KEY, JSON.stringify(letters));
    } catch {
      // ignore storage quota errors
    }
  }, [letters]);

  useEffect(() => {
    try {
      if (stressReport) {
        window.localStorage.setItem(STRESS_REPORT_STORAGE_KEY, JSON.stringify(stressReport));
      } else {
        window.localStorage.removeItem(STRESS_REPORT_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [stressReport]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        PERSONALIZATION_STORAGE_KEY,
        personalizationEnabled ? 'true' : 'false'
      );
    } catch {
      // ignore storage errors
    }
  }, [personalizationEnabled]);

  useEffect(() => {
    if (!sessions.some((s) => s.id === activeSessionId) && sessions.length > 0) {
      setActiveSessionId(sessions[0].id);
    }
  }, [sessions, activeSessionId]);

  const stressProfile = useMemo(
    () => buildChatStressProfile(sessions, stressReport, personalizationEnabled),
    [sessions, stressReport, personalizationEnabled]
  );

  const handleCreateSession = (personaId: PersonaId = 'seoyun', emotion = ''): string => {
    const fresh = createInitialSession(personaId, emotion);
    setSessions((prev) => [fresh, ...prev]);
    setActiveSessionId(fresh.id);
    setActiveTab('counseling');
    return fresh.id;
  };

  const handleUpdateSession = (id: string, updater: (prev: ChatSession) => ChatSession) => {
    setSessions((prev) =>
      prev.map((session) => (session.id === id ? updater(session) : session))
    );
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fallback = createInitialSession();
        setActiveSessionId(fallback.id);
        return [fallback];
      }
      if (activeSessionId === id) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  };

  const handleClassifyMessage = (
    sessionId: string,
    messageId: string,
    text: string,
    emotion: string
  ) => {
    void (async () => {
      try {
        const res = await fetch('/api/classify-message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, emotion }),
        });
        if (!res.ok) return;
        const tag = (await res.json()) as MessageStressTag;
        if (!tag?.primaryCategory) return;

        setSessions((prev) =>
          prev.map((session) => {
            if (session.id !== sessionId) return session;
            return {
              ...session,
              messages: session.messages.map((m) =>
                m.id === messageId ? { ...m, stressTag: tag } : m
              ),
            };
          })
        );
      } catch {
        // non-blocking background classification
      }
    })();
  };

  const handleRunFullAnalysis = async () => {
    if (isAnalyzing) return;
    const metrics = computeStressMetrics(sessions);
    if (metrics.allUserEntries.length === 0) return;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const payloadEntries = metrics.allUserEntries.map((e) => ({
        id: e.messageId,
        sessionTitle: e.sessionTitle,
        emotion: e.emotion,
        text: e.text,
        createdAt: e.createdAt,
        existingCategory: e.categoryId,
      }));

      const res = await fetch('/api/analyze-stress', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries: payloadEntries }),
      });

      const data = (await res.json()) as {
        classifications?: Array<{
          id: string;
          primaryCategory: StressCategoryId;
          intensity: number;
          triggerKeyword: string;
        }>;
        report?: StressAnalysisReport;
        error?: string;
      };

      if (!res.ok || data.error || !data.report) {
        setAnalysisError(data.error || '대화 패턴을 분석하는 중 문제가 발생했습니다.');
        return;
      }

      const tagById = new Map<string, MessageStressTag>();
      const now = Date.now();
      for (const item of data.classifications ?? []) {
        tagById.set(item.id, {
          primaryCategory: item.primaryCategory,
          intensity: item.intensity,
          triggerKeyword: item.triggerKeyword,
          classifiedAt: now,
        });
      }

      if (tagById.size > 0) {
        setSessions((prev) =>
          prev.map((session) => ({
            ...session,
            messages: session.messages.map((m) => {
              const updatedTag = tagById.get(m.id);
              return updatedTag ? { ...m, stressTag: updatedTag } : m;
            }),
          }))
        );
      }

      setStressReport(data.report);
    } catch {
      setAnalysisError('네트워크 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleManualReclassify = (
    sessionId: string,
    messageId: string,
    categoryId: StressCategoryId
  ) => {
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== sessionId) return session;
        return {
          ...session,
          messages: session.messages.map((m) => {
            if (m.id !== messageId) return m;
            return {
              ...m,
              stressTag: {
                primaryCategory: categoryId,
                intensity: m.stressTag?.intensity ?? 3,
                triggerKeyword: m.stressTag?.triggerKeyword ?? '직접 분류함',
                classifiedAt: Date.now(),
              },
            };
          }),
        };
      })
    );
  };

  const handleUpdateCounselingGuidance = (guidance: string) => {
    if (!stressReport) return;
    setStressReport({
      ...stressReport,
      counselingGuidance: guidance || stressReport.counselingGuidance,
    });
  };

  const handleOpenSessionFromAnalytics = (sessionId: string) => {
    setActiveSessionId(sessionId);
    setActiveTab('counseling');
  };

  const handleSaveLetter = (letter: ComfortLetter) => {
    setLetters((prev) => [letter, ...prev]);
  };

  const handleDeleteLetter = (id: string) => {
    setLetters((prev) => prev.filter((l) => l.id !== id));
  };

  const currentPersonaId =
    sessions.find((s) => s.id === activeSessionId)?.personaId ?? 'seoyun';

  return (
    <div className="min-h-screen bg-[#F6F7F5] text-[#1F2421]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E3E7E1] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-5 sm:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('counseling')}
            className="font-serif text-lg font-bold tracking-tight text-[#1A2620] transition-colors hover:text-[#1E4D3B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E4D3B]"
          >
            선생님의 쉼표
          </button>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav aria-label="주요 메뉴" className="hidden items-center gap-7 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E4D3B] ${
                    isActive
                      ? 'text-[#1E4D3B]'
                      : 'text-[#556159] hover:text-[#1A2620]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[#1E4D3B]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleCreateSession(currentPersonaId)}
              className="rounded-lg bg-[#1E4D3B] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#163B2D] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B]"
            >
              새 상담 시작
            </button>
          </div>
        </div>

        {/* Mobile Compact Nav Row */}
        <nav
          aria-label="모바일 메뉴"
          className="flex items-center justify-between overflow-x-auto border-t border-[#EFF2EE] bg-white px-3 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative px-2 py-2.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  isActive ? 'text-[#1E4D3B]' : 'text-[#5E6A62]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 bottom-0 h-[2px] bg-[#1E4D3B]"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Active Workspace */}
      {activeTab === 'counseling' && (
        <CounselingRoom
          sessions={sessions}
          activeSessionId={activeSessionId}
          stressProfile={stressProfile}
          onSelectSession={setActiveSessionId}
          onCreateSession={handleCreateSession}
          onUpdateSession={handleUpdateSession}
          onDeleteSession={handleDeleteSession}
          onSaveLetter={handleSaveLetter}
          onOpenLettersTab={() => setActiveTab('letters')}
          onOpenAnalyticsTab={() => setActiveTab('analytics')}
          onClassifyMessage={handleClassifyMessage}
        />
      )}

      {activeTab === 'analytics' && (
        <StressAnalytics
          sessions={sessions}
          report={stressReport}
          personalizationEnabled={personalizationEnabled}
          isAnalyzing={isAnalyzing}
          analysisError={analysisError}
          onTogglePersonalization={() => setPersonalizationEnabled((prev) => !prev)}
          onRunFullAnalysis={handleRunFullAnalysis}
          onManualReclassify={handleManualReclassify}
          onUpdateCounselingGuidance={handleUpdateCounselingGuidance}
          onOpenSession={handleOpenSessionFromAnalytics}
          onStartWithPersona={(personaId) => handleCreateSession(personaId)}
        />
      )}

      {activeTab === 'breathing' && (
        <BreathingSanctuary onReturnToChat={() => setActiveTab('counseling')} />
      )}

      {activeTab === 'letters' && (
        <ComfortLettersArchive
          letters={letters}
          onSaveLetter={handleSaveLetter}
          onDeleteLetter={handleDeleteLetter}
        />
      )}

      {activeTab === 'resources' && (
        <RestResources onOpenCounseling={() => setActiveTab('counseling')} />
      )}
    </div>
  );
}
