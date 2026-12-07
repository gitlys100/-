import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Pencil,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { COUNSELOR_PERSONAS, STRESS_CATEGORIES } from '../data/sanctuaryData';
import {
  type ChatSession,
  type PersonaId,
  type StressAnalysisReport,
  type StressCategoryId,
} from '../types/counseling';
import { computeStressMetrics, getCategoryMeta } from '../utils/stressMetrics';
import { ResilientImage } from './ResilientImage';

interface StressAnalyticsProps {
  sessions: ChatSession[];
  report: StressAnalysisReport | null;
  personalizationEnabled: boolean;
  isAnalyzing: boolean;
  analysisError: string | null;
  onTogglePersonalization: () => void;
  onRunFullAnalysis: () => Promise<void>;
  onManualReclassify: (
    sessionId: string,
    messageId: string,
    categoryId: StressCategoryId
  ) => void;
  onUpdateCounselingGuidance: (guidance: string) => void;
  onOpenSession: (sessionId: string) => void;
  onStartWithPersona: (personaId: PersonaId) => void;
}

function formatShortDate(ts: number): string {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m}.${day} ${hh}:${mm}`;
}

function getIntensityLabel(intensity?: number): string {
  if (!intensity) return '분류 전';
  if (intensity >= 5) return '매우 높음 (5/5)';
  if (intensity === 4) return '높음 (4/5)';
  if (intensity === 3) return '보통 (3/5)';
  if (intensity === 2) return '낮음 (2/5)';
  return '가벼움 (1/5)';
}

export function StressAnalytics({
  sessions,
  report,
  personalizationEnabled,
  isAnalyzing,
  analysisError,
  onTogglePersonalization,
  onRunFullAnalysis,
  onManualReclassify,
  onUpdateCounselingGuidance,
  onOpenSession,
  onStartWithPersona,
}: StressAnalyticsProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | StressCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isEditingGuidance, setIsEditingGuidance] = useState(false);
  const [guidanceDraft, setGuidanceDraft] = useState('');

  const metrics = useMemo(() => computeStressMetrics(sessions), [sessions]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return metrics.allUserEntries.filter((entry) => {
      if (selectedCategory !== 'all' && entry.categoryId !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        entry.text.toLowerCase().includes(q) ||
        entry.sessionTitle.toLowerCase().includes(q) ||
        (entry.triggerKeyword && entry.triggerKeyword.toLowerCase().includes(q))
      );
    });
  }, [metrics.allUserEntries, selectedCategory, searchQuery]);

  const recommendedPersona = report
    ? COUNSELOR_PERSONAS.find((p) => p.id === report.recommendedPersonaId) ?? COUNSELOR_PERSONAS[0]
    : null;

  const hasAnyConversations = metrics.allUserEntries.length > 0;
  const newSinceLastAnalysis = report
    ? Math.max(0, metrics.allUserEntries.length - report.analyzedMessageCount)
    : metrics.allUserEntries.length;

  const handleOpenEditGuidance = () => {
    setGuidanceDraft(report?.counselingGuidance ?? '');
    setIsEditingGuidance(true);
  };

  const handleSaveGuidance = () => {
    onUpdateCounselingGuidance(guidanceDraft.trim());
    setIsEditingGuidance(false);
  };

  return (
    <main className="mx-auto w-full max-w-[1240px] px-5 py-10 sm:px-8 sm:py-14">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E3E7E1] pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs text-[#647068]">데이터 분석 · 나만의 스트레스 분류 지도</p>
          <h1 className="mt-2.5 font-serif text-3xl leading-[1.35] font-bold text-[#1A241E] text-balance sm:text-4xl">
            대화 속에서 드러난 나의 스트레스 영역
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-[1.8] text-[#4C5850] break-keep">
            상담실에서 나눈 이야기를 민원·업무·수업·생활지도·관계·개인 소진 6개 영역으로 자동 분류합니다.
            분석된 패턴은 다음 상담에 자연스럽게 반영되어 선생님을 더 깊이 이해하는 데 쓰입니다.
          </p>
        </div>

        {hasAnyConversations && (
          <div className="flex flex-col items-start gap-2 md:items-end shrink-0">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => void onRunFullAnalysis()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E4D3B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#163B2D] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
              {isAnalyzing
                ? '대화 패턴 분석 중...'
                : report
                  ? '전체 대화 다시 분석하기'
                  : '대화 전체 심층 분석하기'}
            </button>
            <span className="text-xs text-[#6E7A72] tabular-nums">
              {report
                ? `최근 분석 ${formatShortDate(report.analyzedAt)}${
                    newSinceLastAnalysis > 0 ? ` · 새 발화 ${newSinceLastAnalysis}건` : ''
                  }`
                : `분석 대기 발화 ${metrics.allUserEntries.length}건`}
            </span>
          </div>
        )}
      </div>

      {analysisError && (
        <div className="mt-6 rounded-xl border border-[#ECCFC8] bg-[#FDF6F4] px-5 py-3.5 text-sm text-[#8E3524]">
          {analysisError}
        </div>
      )}

      {/* Empty State */}
      {!hasAnyConversations ? (
        <section className="mt-8 rounded-2xl border border-[#E3E7E1] bg-white p-8 sm:p-12">
          <div className="max-w-2xl">
            <p className="text-xs text-[#647068]">아직 누적된 상담 대화가 없습니다</p>
            <h2 className="mt-2 font-serif text-2xl font-bold text-[#1A241E]">
              상담실에서 첫 이야기를 나누면 자동으로 분류가 시작됩니다
            </h2>
            <p className="mt-3 text-sm leading-[1.85] text-[#4C5850] break-keep">
              선생님이 상담실에 남긴 한마디 한마디는 아래 6가지 교직 스트레스 영역으로 분류되어
              어느 분야에서 가장 많이 지치시는지 한눈에 보여드리고, 앞으로의 상담 방향을 맞춤 조율합니다.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STRESS_CATEGORIES.map((cat, idx) => (
              <div
                key={cat.id}
                className="rounded-xl border border-[#EAECE8] bg-[#FAFBF9] p-5"
              >
                <p className="text-xs text-[#6B776F] tabular-nums">0{idx + 1}. {cat.shortLabel}</p>
                <h3 className="mt-1.5 font-serif text-base font-bold text-[#1A241E]">{cat.label}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5B675F] break-keep">
                  {cat.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 border-t border-[#EFF2EE] pt-6">
            <button
              type="button"
              onClick={() => onStartWithPersona('seoyun')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E4D3B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#163B2D] whitespace-nowrap"
            >
              상담실에서 첫 이야기 시작하기
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* 4-Column Top Summary Strip */}
          <section className="mt-8 grid divide-y divide-[#E6EAE4] rounded-2xl border border-[#E3E7E1] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
            <div className="p-6">
              <p className="text-xs text-[#68746C]">가장 부담이 큰 영역</p>
              <p className="mt-2 font-serif text-2xl font-bold text-[#1A241E]">
                {metrics.topCategory ? metrics.topCategory.meta.shortLabel : '분석 대기'}
              </p>
              <p className="mt-1 text-xs text-[#5E6A62] tabular-nums">
                {metrics.topCategory
                  ? `${metrics.topCategory.meta.label} · ${metrics.topCategory.sharePercent}%`
                  : '심층 분석을 실행해 보세요'}
              </p>
            </div>

            <div className="p-6">
              <p className="text-xs text-[#68746C]">분류된 상담 발화</p>
              <p className="mt-2 font-serif text-2xl font-bold text-[#1A241E] tabular-nums">
                {metrics.classifiedEntries.length}
                <span className="ml-1 font-sans text-sm font-normal text-[#737F77]">
                  / {metrics.allUserEntries.length}건
                </span>
              </p>
              <p className="mt-1 text-xs text-[#5E6A62] tabular-nums">
                {metrics.unclassifiedCount > 0
                  ? `미분류 ${metrics.unclassifiedCount}건 · 전체 분석으로 통합 가능`
                  : '모든 대화 발화 분류 완료'}
              </p>
            </div>

            <div className="p-6">
              <p className="text-xs text-[#68746C]">평균 정서 부담도</p>
              <p className="mt-2 font-serif text-2xl font-bold text-[#1A241E] tabular-nums">
                {metrics.overallAvgIntensity > 0 ? metrics.overallAvgIntensity.toFixed(1) : '—'}
                <span className="ml-1 font-sans text-sm font-normal text-[#737F77]">/ 5.0</span>
              </p>
              <p className="mt-1 text-xs text-[#5E6A62]">
                {metrics.overallAvgIntensity >= 4
                  ? '정서적 소진이 매우 높은 상태입니다'
                  : metrics.overallAvgIntensity >= 3
                    ? '꾸준한 돌봄과 경계 회복이 필요합니다'
                    : metrics.overallAvgIntensity > 0
                      ? '비교적 차분히 마음을 살피고 계십니다'
                      : '분류 완료 후 자동 집계됩니다'}
              </p>
            </div>

            <div className="flex flex-col justify-between p-6">
              <div>
                <p className="text-xs text-[#68746C]">상담사 맞춤 반영</p>
                <p className="mt-2 font-serif text-lg font-bold text-[#1A241E]">
                  {personalizationEnabled ? '상담에 반영 중' : '반영 일시 중지'}
                </p>
              </div>
              <button
                type="button"
                onClick={onTogglePersonalization}
                className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#D8DFD9] bg-[#FAFBF9] px-3 py-1.5 text-xs font-medium text-[#1E4D3B] transition-colors hover:bg-[#EFF4F0] whitespace-nowrap"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {personalizationEnabled ? '맞춤 반영 끄기' : '맞춤 반영 켜기'}
              </button>
            </div>
          </section>

          {/* 2-Column Core Analytics + Personalized Counseling Brief */}
          <section className="mt-8 grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left: Category Distribution Bars */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="flex items-baseline justify-between gap-4 border-b border-[#EFF2EE] pb-4">
                  <div>
                    <h2 className="font-serif text-xl font-bold text-[#1A241E]">
                      01. 영역별 스트레스 분포
                    </h2>
                    <p className="mt-1 text-xs text-[#6B776F]">
                      각 영역을 클릭하면 아래 대화 기록에서 해당 분야만 모아볼 수 있습니다
                    </p>
                  </div>
                  <BarChart3 className="h-4 w-4 text-[#737F77] shrink-0" />
                </div>

                {isAnalyzing ? (
                  <div className="mt-6 space-y-5">
                    {STRESS_CATEGORIES.map((c) => (
                      <div key={c.id} className="space-y-2">
                        <div className="h-4 w-40 animate-pulse rounded bg-[#EDF1EE]" />
                        <div className="h-2.5 w-full animate-pulse rounded bg-[#F1F4F1]" />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-6 space-y-5">
                    {metrics.categoryStats.map((stat) => {
                      const isSelected = selectedCategory === stat.meta.id;
                      const widthPct = stat.count > 0 ? Math.max(6, stat.sharePercent) : 0;
                      return (
                        <button
                          key={stat.meta.id}
                          type="button"
                          onClick={() =>
                            setSelectedCategory((prev) =>
                              prev === stat.meta.id ? 'all' : stat.meta.id
                            )
                          }
                          className={`block w-full rounded-xl p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] ${
                            isSelected ? 'bg-[#F1F6F2] ring-1 ring-[#1E4D3B]/30' : 'hover:bg-[#FAFBF9]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-4">
                            <div className="min-w-0">
                              <span className="text-sm font-semibold text-[#1D2722]">
                                {stat.meta.label}
                              </span>
                              {stat.topTriggers.length > 0 && (
                                <span className="ml-2 text-xs text-[#6B776F]">
                                  · {stat.topTriggers.join(', ')}
                                </span>
                              )}
                            </div>
                            <div className="flex items-baseline gap-2.5 text-xs tabular-nums shrink-0">
                              <span className="font-semibold text-[#1A241E]">
                                {stat.count}회 ({stat.sharePercent}%)
                              </span>
                              <span className="text-[#737F77]">
                                {stat.count > 0 ? `부담 ${stat.avgIntensity.toFixed(1)}` : '—'}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#EDF1EE]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${widthPct}%`,
                                backgroundColor: stat.meta.barColor,
                              }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#EFF2EE] pt-4 text-xs text-[#737F77]">
                <span>분류 체계: 민원 · 업무 · 수업 · 생활지도 · 관계 · 개인 소진</span>
                {selectedCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('all')}
                    className="font-medium text-[#1E4D3B] underline underline-offset-4"
                  >
                    전체 필터 해제
                  </button>
                )}
              </div>
            </div>

            {/* Right: Personalized Counseling Profile */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8 lg:col-span-5">
              <div>
                <div className="border-b border-[#EFF2EE] pb-4">
                  <h2 className="font-serif text-xl font-bold text-[#1A241E]">
                    02. 맞춤 상담 브리프
                  </h2>
                  <p className="mt-1 text-xs text-[#6B776F]">
                    이 분석 내용이 상담사에게 전달되어 선생님을 더 깊이 이해합니다
                  </p>
                </div>

                {isAnalyzing ? (
                  <div className="mt-6 space-y-4">
                    <div className="h-4 w-32 animate-pulse rounded bg-[#EDF1EE]" />
                    <div className="h-16 w-full animate-pulse rounded-lg bg-[#F1F4F1]" />
                    <div className="h-24 w-full animate-pulse rounded-lg bg-[#F1F4F1]" />
                  </div>
                ) : report ? (
                  <div className="mt-6 space-y-6">
                    <div>
                      <p className="text-xs font-medium text-[#647068]">누적 패턴 진단</p>
                      <p className="mt-2 text-sm leading-[1.85] text-[#28322C] break-keep">
                        {report.corePatternSummary}
                      </p>
                    </div>

                    {report.recurringTriggers.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-[#647068]">반복되는 스트레스 요인</p>
                        <p className="mt-2 text-sm leading-relaxed text-[#1E4D3B] font-medium">
                          {report.recurringTriggers.join('  ·  ')}
                        </p>
                      </div>
                    )}

                    <div className="border-t border-[#EFF2EE] pt-5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-[#647068]">
                          상담사에게 전달되는 맞춤 가이드
                        </p>
                        {!isEditingGuidance && (
                          <button
                            type="button"
                            onClick={handleOpenEditGuidance}
                            className="inline-flex items-center gap-1 text-xs text-[#1E4D3B] hover:underline"
                          >
                            <Pencil className="h-3 w-3" />
                            직접 다듬기
                          </button>
                        )}
                      </div>

                      {isEditingGuidance ? (
                        <div className="mt-2.5 space-y-2.5">
                          <textarea
                            rows={3}
                            value={guidanceDraft}
                            onChange={(e) => setGuidanceDraft(e.target.value)}
                            className="w-full rounded-xl border border-[#1E4D3B] bg-[#FAFBF9] p-3 text-sm leading-relaxed text-[#1F2723] focus:outline-none"
                            placeholder="예: 해결책보다 먼저 감정을 들어주고, 민원 관련해서는 내 탓이 아니라는 점을 짚어주면 좋겠어요."
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setIsEditingGuidance(false)}
                              className="rounded-lg border border-[#DCE2DC] px-3 py-1.5 text-xs text-[#546159] hover:bg-[#F5F7F5]"
                            >
                              취소
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveGuidance}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#1E4D3B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#163B2D]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              저장
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 rounded-xl bg-[#F7F9F7] p-4 text-sm leading-[1.8] text-[#2B352F] break-keep">
                          {report.counselingGuidance}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 rounded-xl border border-dashed border-[#D6DDD7] bg-[#FAFBF9] p-6">
                    <p className="font-serif text-base font-bold text-[#222D27]">
                      심층 분석 리포트를 아직 생성하지 않았습니다
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-[#5E6A62] break-keep">
                      실시간 분류 데이터는 이미 상담에 반영되고 있으며, 상단의{' '}
                      <strong className="font-medium text-[#1E4D3B]">대화 전체 심층 분석하기</strong>를
                      누르시면 반복되는 스트레스 원인과 맞춤 상담 전략까지 한 번에 정리해 드립니다.
                    </p>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => void onRunFullAnalysis()}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#1E4D3B] px-4 py-2 text-xs font-medium text-white hover:bg-[#163B2D]"
                    >
                      지금 심층 분석 실행
                    </button>
                  </div>
                )}
              </div>

              {/* Recommended Counselor Footer */}
              {recommendedPersona && report && (
                <div className="mt-6 border-t border-[#EFF2EE] pt-5">
                  <p className="text-xs text-[#68746C]">현재 패턴에 가장 잘 맞는 상담사</p>
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <ResilientImage
                        src={recommendedPersona.imageSrc}
                        alt={`${recommendedPersona.name} 문양`}
                        fallbackLabel={recommendedPersona.name}
                        className="h-10 w-10 shrink-0 rounded-lg object-cover ring-1 ring-[#E5EAE4]"
                      />
                      <div className="min-w-0">
                        <p className="font-serif text-sm font-bold text-[#1A241E]">
                          {recommendedPersona.name} · {recommendedPersona.title}
                        </p>
                        <p className="truncate text-xs text-[#647068]">
                          {report.recommendedPersonaReason}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartWithPersona(recommendedPersona.id)}
                      className="rounded-lg border border-[#1E4D3B]/35 bg-[#F2F7F3] px-3.5 py-2 text-xs font-medium text-[#1E4D3B] transition-colors hover:bg-[#1E4D3B] hover:text-white whitespace-nowrap shrink-0"
                    >
                      대화 시작
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Tailored Protective Suggestions (only when report exists) */}
          {report && report.protectiveSuggestions.length > 0 && (
            <section className="mt-8 rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-8">
              <div className="border-b border-[#EFF2EE] pb-4">
                <h2 className="font-serif text-xl font-bold text-[#1A241E]">
                  03. 선생님의 핵심 스트레스 영역을 위한 돌봄 제안
                </h2>
                <p className="mt-1 text-xs text-[#6B776F]">
                  {getCategoryMeta(report.topCategoryId).label} 부담을 조금이라도 덜어낼 수 있는 현실적인 제안입니다
                </p>
              </div>
              <div className="mt-5 grid gap-5 md:grid-cols-3">
                {report.protectiveSuggestions.map((item, idx) => (
                  <div key={idx} className="space-y-2">
                    <p className="text-xs font-medium text-[#1E4D3B] tabular-nums">
                      제안 0{idx + 1}
                    </p>
                    <p className="text-sm leading-[1.8] text-[#2A342E] break-keep">{item}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Classified Utterance Table */}
          <section className="mt-10 rounded-2xl border border-[#E3E7E1] bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-[#EAECE8] p-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-serif text-xl font-bold text-[#1A241E]">
                  분류된 상담 기록 상세
                </h2>
                <p className="mt-1 text-xs text-[#6B776F]">
                  자동 분류가 어색한 기록은 분류 항목을 직접 변경하실 수 있습니다
                </p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#808C84]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="요인 또는 대화 내용 검색"
                  aria-label="대화 기록 검색"
                  className="w-full rounded-lg border border-[#DCE2DC] bg-[#FAFBF9] py-2 pr-3 pl-8 text-xs text-[#1F2723] placeholder:text-[#89948C] focus:border-[#1E4D3B] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[#EFF2EE] bg-[#FAFBFA] px-6 py-3">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === 'all'
                    ? 'bg-[#1E4D3B] text-white'
                    : 'bg-white text-[#526057] ring-1 ring-[#E2E6E0] hover:text-[#1A2620]'
                }`}
              >
                전체 ({metrics.allUserEntries.length})
              </button>
              {STRESS_CATEGORIES.map((cat) => {
                const count =
                  metrics.categoryStats.find((s) => s.meta.id === cat.id)?.count ?? 0;
                const active = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                      active
                        ? 'bg-[#1E4D3B] text-white'
                        : 'bg-white text-[#526057] ring-1 ring-[#E2E6E0] hover:text-[#1A2620]'
                    }`}
                  >
                    {cat.shortLabel} ({count})
                  </button>
                );
              })}
            </div>

            {filteredEntries.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-[#6B776F]">
                조건에 맞는 상담 기록이 없습니다.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#EAECE8] text-xs text-[#6B776F]">
                      <th className="py-3.5 pr-4 pl-6 font-medium whitespace-nowrap">일시</th>
                      <th className="px-4 py-3.5 font-medium whitespace-nowrap">분류 영역</th>
                      <th className="px-4 py-3.5 font-medium whitespace-nowrap">핵심 요인</th>
                      <th className="px-4 py-3.5 font-medium whitespace-nowrap">부담도</th>
                      <th className="px-4 py-3.5 font-medium">상담 발화</th>
                      <th className="py-3.5 pr-6 pl-4 text-right font-medium whitespace-nowrap">
                        이동
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F2EE]">
                    {filteredEntries.map((entry) => (
                      <tr
                        key={entry.messageId}
                        className="transition-colors hover:bg-[#FAFBF9]"
                      >
                        <td className="py-3.5 pr-4 pl-6 text-xs text-[#6B776F] tabular-nums whitespace-nowrap">
                          {formatShortDate(entry.createdAt)}
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <select
                            aria-label="스트레스 분류 영역 변경"
                            value={entry.categoryId ?? ''}
                            onChange={(e) => {
                              const nextCat = e.target.value as StressCategoryId;
                              if (nextCat) {
                                onManualReclassify(entry.sessionId, entry.messageId, nextCat);
                              }
                            }}
                            className="rounded-md border border-[#DCE2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2A24] focus:border-[#1E4D3B] focus:outline-none"
                          >
                            {!entry.categoryId && <option value="">미분류</option>}
                            {STRESS_CATEGORIES.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.shortLabel}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-medium text-[#2A352F] whitespace-nowrap">
                          {entry.triggerKeyword || '—'}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#59655D] tabular-nums whitespace-nowrap">
                          {getIntensityLabel(entry.intensity)}
                        </td>
                        <td className="max-w-md px-4 py-3.5 text-xs leading-relaxed text-[#3B453F]">
                          <p className="line-clamp-2 break-keep">{entry.text}</p>
                        </td>
                        <td className="py-3.5 pr-6 pl-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onOpenSession(entry.sessionId)}
                            className="text-xs font-medium text-[#1E4D3B] underline underline-offset-4 hover:text-[#143528]"
                          >
                            대화 보기
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}
