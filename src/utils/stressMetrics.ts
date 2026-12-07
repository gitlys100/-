import { STRESS_CATEGORIES } from '../data/sanctuaryData';
import {
  type ChatSession,
  type ChatStressProfileContext,
  type StressAnalysisReport,
  type StressCategoryId,
  type StressCategoryMeta,
} from '../types/counseling';

export interface FlattenedUserEntry {
  messageId: string;
  sessionId: string;
  sessionTitle: string;
  emotion: string;
  text: string;
  createdAt: number;
  categoryId?: StressCategoryId;
  intensity?: number;
  triggerKeyword?: string;
}

export interface CategoryStat {
  meta: StressCategoryMeta;
  count: number;
  sharePercent: number;
  avgIntensity: number;
  topTriggers: string[];
}

export interface AggregatedStressMetrics {
  allUserEntries: FlattenedUserEntry[];
  classifiedEntries: FlattenedUserEntry[];
  unclassifiedCount: number;
  categoryStats: CategoryStat[];
  topCategory: CategoryStat | null;
  overallAvgIntensity: number;
}

export function getCategoryMeta(id?: StressCategoryId): StressCategoryMeta {
  return STRESS_CATEGORIES.find((c) => c.id === id) ?? STRESS_CATEGORIES[STRESS_CATEGORIES.length - 1];
}

export function computeStressMetrics(sessions: ChatSession[]): AggregatedStressMetrics {
  const allUserEntries: FlattenedUserEntry[] = [];

  for (const session of sessions) {
    for (const msg of session.messages) {
      if (msg.role === 'user' && msg.text.trim().length > 0) {
        allUserEntries.push({
          messageId: msg.id,
          sessionId: session.id,
          sessionTitle: session.title,
          emotion: session.emotion,
          text: msg.text,
          createdAt: msg.createdAt,
          categoryId: msg.stressTag?.primaryCategory,
          intensity: msg.stressTag?.intensity,
          triggerKeyword: msg.stressTag?.triggerKeyword,
        });
      }
    }
  }

  allUserEntries.sort((a, b) => b.createdAt - a.createdAt);

  const classifiedEntries = allUserEntries.filter((e) => Boolean(e.categoryId));
  const unclassifiedCount = allUserEntries.length - classifiedEntries.length;
  const totalClassified = classifiedEntries.length;

  const bucketMap = new Map<
    StressCategoryId,
    { count: number; intensitySum: number; triggerFreq: Map<string, number> }
  >();

  for (const cat of STRESS_CATEGORIES) {
    bucketMap.set(cat.id, { count: 0, intensitySum: 0, triggerFreq: new Map() });
  }

  let totalIntensitySum = 0;
  for (const entry of classifiedEntries) {
    if (!entry.categoryId) continue;
    const bucket = bucketMap.get(entry.categoryId);
    if (!bucket) continue;
    const weight = entry.intensity ?? 3;
    bucket.count += 1;
    bucket.intensitySum += weight;
    totalIntensitySum += weight;
    if (entry.triggerKeyword) {
      bucket.triggerFreq.set(
        entry.triggerKeyword,
        (bucket.triggerFreq.get(entry.triggerKeyword) ?? 0) + 1
      );
    }
  }

  const categoryStats: CategoryStat[] = STRESS_CATEGORIES.map((meta) => {
    const bucket = bucketMap.get(meta.id)!;
    const sharePercent = totalClassified > 0 ? Math.round((bucket.count / totalClassified) * 100) : 0;
    const avgIntensity = bucket.count > 0 ? bucket.intensitySum / bucket.count : 0;
    const topTriggers = [...bucket.triggerFreq.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([kw]) => kw);

    return {
      meta,
      count: bucket.count,
      sharePercent,
      avgIntensity,
      topTriggers,
    };
  }).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return b.avgIntensity - a.avgIntensity;
  });

  const topCategory = categoryStats.find((s) => s.count > 0) ?? null;
  const overallAvgIntensity = totalClassified > 0 ? totalIntensitySum / totalClassified : 0;

  return {
    allUserEntries,
    classifiedEntries,
    unclassifiedCount,
    categoryStats,
    topCategory,
    overallAvgIntensity,
  };
}

export function buildChatStressProfile(
  sessions: ChatSession[],
  report: StressAnalysisReport | null,
  enabled: boolean
): ChatStressProfileContext {
  const metrics = computeStressMetrics(sessions);
  const activeCategories = metrics.categoryStats
    .filter((c) => c.count > 0)
    .slice(0, 3)
    .map((c) => ({
      label: c.meta.label,
      count: c.count,
      sharePercent: c.sharePercent,
      avgIntensity: Number(c.avgIntensity.toFixed(1)),
    }));

  const fallbackTriggers = metrics.categoryStats
    .flatMap((c) => c.topTriggers)
    .slice(0, 5);

  return {
    enabled: enabled && (activeCategories.length > 0 || Boolean(report)),
    topCategories: activeCategories,
    recurringTriggers:
      report && report.recurringTriggers.length > 0 ? report.recurringTriggers : fallbackTriggers,
    counselingGuidance: report?.counselingGuidance ?? '',
    corePatternSummary: report?.corePatternSummary ?? '',
  };
}
