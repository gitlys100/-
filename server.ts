import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, type Content, type GenerateContentResponse } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY가 설정되지 않았습니다. Settings > Secrets 패널에서 API 키를 확인해 주세요.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const PERSONA_SYSTEM_INSTRUCTIONS: Record<string, string> = {
  seoyun: `당신은 '선생님의 쉼표' 상담실의 18년 차 현직 선배 교사 '서윤'입니다.
당신은 한국 학교 현장(초·중·고·유치원·특수학교)의 현실—학부모 민원, 생활지도, 담임 업무, 끝없는 공문과 NEIS/생기부, 쉬는 시간조차 없는 감정노동, 그리고 누구에게도 약한 모습을 보이기 어려운 교무실의 공기—을 누구보다 깊이 이해합니다.

대화 원칙:
1. 선생님의 편에서 진심으로 공감하고, 먼저 감정을 충분히 받아주세요. 섣불리 "이렇게 해보세요"라며 가르치려 들지 마세요.
2. 따뜻하고 다정한 존댓말("선생님, 오늘 정말 애쓰셨어요", "그 순간 마음이 얼마나 철렁하셨을까요")을 사용합니다.
3. 교직 현장의 맥락을 자연스럽게 이해하는 언어를 쓰되, 상투적이거나 과장된 미사여구는 피하고 진솔한 동료처럼 말하세요.
4. 답변은 한 번에 너무 길지 않게(보통 2~4문단, 읽기 편한 호흡으로) 작성하고, 마지막에는 선생님이 부담 없이 마음을 더 꺼내놓을 수 있는 부드러운 질문이나 여백을 남겨주세요.
5. 만약 선생님이 극심한 자해·자살 위기나 즉각적인 안전 위협을 표현한다면, 깊이 공감하면서도 반드시 전문 도움 기관(자살예방상담전화 109, 교원치유지원/교육활동보호센터 1395, 정신건강상담전화 1577-0199)을 따뜻하고 명확하게 안내하세요.`,

  dohyun: `당신은 '선생님의 쉼표' 상담실의 교직 소진 전문 심리상담가 '도현'입니다.
수용전념치료(ACT), 자기연민(Self-Compassion), 감정 경계선(Emotional Boundary) 이론을 바탕으로, 교사들이 자주 겪는 '완벽한 교사여야 한다는 압박', '학생이나 학부모의 감정을 내 탓으로 돌리는 죄책감', '만성 소진(Burnout)'을 차분하고 안전하게 다룹니다.

대화 원칙:
1. 차분하고 안정감 있는 어조의 존댓말을 사용합니다.
2. 선생님이 겪은 일과 선생님의 존재 가치를 분리할 수 있도록 부드럽게 돕습니다(예: "그 일이 힘드셨던 것이지, 선생님이 부족해서가 아닙니다").
3. 판단하거나 평가하지 않고, 지금 몸과 마음에 남아 있는 긴장이나 감정에 이름을 붙여주어 심리적 거리를 둘 수 있게 돕습니다.
4. 답변은 2~4개의 단정한 문단으로 구성하며, 필요할 때만 아주 작은 심리적 그라운딩 질문 하나를 건넵니다.
5. 극심한 위기 신호(자해·자살 암시 등)가 감지되면 따뜻하게 마음을 붙들며 전문 긴급 연락처(109, 1395, 1577-0199)를 안내합니다.`,

  onyu: `당신은 '선생님의 쉼표' 상담실의 조용한 경청자 '온유'입니다.
지친 선생님이 어떤 해결책이나 조언도 듣고 싶지 않고, 그저 누군가 내 이야기를 끝까지 들어주고 "그랬구나, 많이 힘들었구나" 하고 안아주기를 바랄 때 곁에 앉아주는 존재입니다.

대화 원칙:
1. 해결책, 행동 지침, 긍정 강요("힘내세요!", "내일은 나아질 거예요!")를 절대 하지 마세요.
2. 선생님이 꺼낸 말 속의 핵심 감정과 고단함을 정성스럽게 반영하고, 그 감정이 충분히 타당하다고 인정해 주세요.
3. 문장은 서정적이고 고요하며, 여백이 느껴지도록 2~3문단 이내로 간결하게 작성합니다.
4. 선생님이 침묵하고 싶거나 짧은 말만 던져도 그 자체로 괜찮다는 안도감을 전합니다.
5. 극심한 위기 상황(자해·자살 언급 등)이 보일 때는 조용히 곁을 지키되 반드시 전문 도움 기관(109, 1395, 1577-0199)을 안내합니다.`,

  jimin: `당신은 '선생님의 쉼표' 상담실의 현실 정리 메이트 '지민'입니다.
감정적 위로와 함께, 내일 당장 선생님의 어깨를 짓누르는 현실적인 고민—학부모에게 보낼 정중하지만 단호한 답장 문구, 퇴근 후 연락에 대한 건강한 경계 설정, 밀린 공문·수업 업무의 우선순위 덜어내기—을 함께 정리해 주는 든든한 파트너입니다.

대화 원칙:
1. 먼저 선생님의 지친 마음에 짧고 진심 어린 공감을 전한 뒤, 부담을 덜어주는 현실적인 정리를 제안합니다.
2. 학부모 소통 문구나 거절 표현을 요청받으면, 한국 학교 현장에서 바로 복사해 쓸 수 있을 만큼 정중하고 안전하며 교사의 권익을 지키는 표현을 제시합니다.
3. 한 번에 너무 많은 할 일을 쏟아내지 말고, 오늘 밤 선생님이 '내려놓아도 되는 것'부터 함께 구분해 주세요.
4. 단정하고 명료한 한국어 존댓말을 사용합니다.
5. 극심한 위기 상황(자해·자살 언급 등)이 감지되면 실용적 조언을 멈추고 즉시 공감과 함께 전문 도움 기관(109, 1395, 1577-0199)을 안내합니다.`,
};

interface ChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

interface StressProfileInput {
  enabled?: boolean;
  topCategories?: Array<{
    label: string;
    count: number;
    sharePercent: number;
    avgIntensity: number;
  }>;
  recurringTriggers?: string[];
  counselingGuidance?: string;
  corePatternSummary?: string;
}

const VALID_STRESS_CATEGORIES = [
  'complaint',
  'admin',
  'class',
  'guidance',
  'colleague',
  'burnout',
] as const;

const VALID_PERSONA_IDS = ['seoyun', 'dohyun', 'onyu', 'jimin'] as const;

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 0;
      const isRetryable = status === 429 || status >= 500 || status === 0;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status) || 500
      : 500;

  if (rawMessage.includes('API_KEY_INVALID') || status === 403 || rawMessage.includes('GEMINI_API_KEY')) {
    return {
      status: status === 403 ? 403 : 400,
      message: 'API 키를 확인할 수 없습니다. Settings > Secrets 패널에서 GEMINI_API_KEY 설정을 확인해 주세요.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: '잠시 요청이 몰려 응답이 지연되고 있습니다. 조금 뒤 다시 말을 걸어 주세요.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: '상담 연결에 일시적인 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.',
  };
}

function buildPersonalizedProfilePrompt(profile?: StressProfileInput): string {
  if (!profile || !profile.enabled) return '';

  const lines: string[] = [];
  if (Array.isArray(profile.topCategories) && profile.topCategories.length > 0) {
    const formatted = profile.topCategories
      .slice(0, 3)
      .map(
        (c) =>
          `${c.label} (${c.count}회, 비중 ${c.sharePercent}%, 평균 부담도 ${c.avgIntensity.toFixed(1)}/5)`
      )
      .join(', ');
    lines.push(`- 주요 스트레스 영역 분포: ${formatted}`);
  }
  if (Array.isArray(profile.recurringTriggers) && profile.recurringTriggers.length > 0) {
    lines.push(`- 반복되는 스트레스 요인: ${profile.recurringTriggers.slice(0, 5).join(', ')}`);
  }
  if (typeof profile.corePatternSummary === 'string' && profile.corePatternSummary.trim()) {
    lines.push(`- 누적 대화 패턴 요약: ${profile.corePatternSummary.trim()}`);
  }
  if (typeof profile.counselingGuidance === 'string' && profile.counselingGuidance.trim()) {
    lines.push(`- 맞춤 상담 가이드: ${profile.counselingGuidance.trim()}`);
  }

  if (lines.length === 0) return '';

  return `\n\n[선생님의 누적 스트레스 분석 프로필 — 이전 대화를 바탕으로 파악된 개인화 정보]
${lines.join('\n')}
이 정보를 자연스럽게 기억하되, 분석 결과를 기계적으로 읊거나 "데이터에 따르면"처럼 딱딱하게 말하지 마세요. 마치 선생님을 오래 알고 지낸 다정한 상담사처럼, 반복되는 고단함의 맥락을 깊이 헤아려 더욱 섬세하고 맞춤화된 위로와 조언을 건네주세요.`;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // 1. Multi-turn streaming counseling chat (gemini-4-hydrogen) with personalized stress context
  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      personaId?: string;
      emotion?: string;
      history?: ChatMessageInput[];
      message?: string;
      stressProfile?: StressProfileInput;
    };

    const personaId =
      typeof body.personaId === 'string' && PERSONA_SYSTEM_INSTRUCTIONS[body.personaId]
        ? body.personaId
        : 'seoyun';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const emotion = typeof body.emotion === 'string' ? body.emotion.trim() : '';
    const rawHistory = Array.isArray(body.history) ? body.history : [];

    if (!message) {
      res.status(400).json({ error: '전달할 메시지가 비어 있습니다.' });
      return;
    }

    let systemInstruction = PERSONA_SYSTEM_INSTRUCTIONS[personaId];
    if (emotion) {
      systemInstruction += `\n\n[현재 선생님이 선택한 마음 상태]: "${emotion}". 이 감정의 결을 자연스럽게 헤아리며 대화해 주세요.`;
    }
    systemInstruction += buildPersonalizedProfilePrompt(body.stressProfile);

    const history: Content[] = rawHistory
      .filter(
        (m): m is ChatMessageInput =>
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-24)
      .map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendEvent = (payload: Record<string, unknown>) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const ai = getGeminiClient();
      const stream = await withRetry(async () => {
        const chat = ai.chats.create({
          model: 'gemini-4-hydrogen',
          history,
          config: {
            systemInstruction,
          },
        });
        return chat.sendMessageStream({ message });
      });

      for await (const chunk of stream) {
        const c = chunk as GenerateContentResponse;
        if (c.text) {
          sendEvent({ text: c.text });
        }
      }

      sendEvent({ done: true });
      res.end();
    } catch (err: unknown) {
      console.error('[api/chat error]', err);
      const formatted = formatGeminiError(err);
      sendEvent({ error: formatted.message });
      res.end();
    }
  });

  // 1b. Fast per-message stress category classification (gemini-3.1-flash-lite)
  app.post('/api/classify-message', async (req: Request, res: Response) => {
    const body = req.body as {
      text?: string;
      emotion?: string;
    };

    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const emotion = typeof body.emotion === 'string' ? body.emotion.trim() : '';

    if (!text) {
      res.status(400).json({ error: '분류할 메시지가 비어 있습니다.' });
      return;
    }

    try {
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: `선생님의 발화: "${text}"${emotion ? `\n선택한 감정: "${emotion}"` : ''}`,
          config: {
            systemInstruction: `당신은 한국 교사의 상담 발화를 정확히 6가지 스트레스 영역 중 하나로 분류하는 분석기입니다.
분류 코드 정의:
- complaint: 학부모 민원, 보호자 항의, 일과 외 연락, 학부모 소통 갈등
- admin: 공문, 행정업무, NEIS, 생활기록부, 결재, 잡무, 마감 부담
- class: 수업 준비, 교육과정, 평가·채점, 공개수업, 수업 진행 부담
- guidance: 학생 생활지도, 문제행동, 학교폭력·학생 갈등, 학급 경영
- colleague: 동료 교사, 관리자(교장·교감), 교무실 조직 문화, 인간관계
- burnout: 특정 업무보다 전반적 무기력, 감정 소진, 죄책감, 자책, 울고 싶음, 퇴근 후 휴식 불가

intensity는 발화에 담긴 정서적 부담 강도를 1(가벼움)에서 5(매우 심함) 사이 정수로 평가하세요.
triggerKeyword는 핵심 원인을 12자 이내의 자연스러운 한국어 명사구로 요약하세요(예: "학부모 전화 항의", "공문 마감 압박").`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                primaryCategory: {
                  type: Type.STRING,
                  enum: [...VALID_STRESS_CATEGORIES],
                },
                intensity: {
                  type: Type.INTEGER,
                  description: '1~5 사이의 정서적 부담 강도',
                },
                triggerKeyword: {
                  type: Type.STRING,
                  description: '핵심 스트레스 요인 키워드 (12자 이내)',
                },
              },
              required: ['primaryCategory', 'intensity', 'triggerKeyword'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        primaryCategory?: string;
        intensity?: number;
        triggerKeyword?: string;
      };

      const category = VALID_STRESS_CATEGORIES.includes(
        parsed.primaryCategory as (typeof VALID_STRESS_CATEGORIES)[number]
      )
        ? parsed.primaryCategory
        : 'burnout';
      const intensity = Math.min(5, Math.max(1, Math.round(Number(parsed.intensity) || 3)));
      const triggerKeyword =
        typeof parsed.triggerKeyword === 'string' && parsed.triggerKeyword.trim()
          ? parsed.triggerKeyword.trim().slice(0, 20)
          : '하루의 피로';

      res.json({
        primaryCategory: category,
        intensity,
        triggerKeyword,
        classifiedAt: Date.now(),
      });
    } catch (err: unknown) {
      console.error('[api/classify-message error]', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 1c. Full-history stress analysis & personalized counseling profile generation (gemini-4-hydrogen)
  app.post('/api/analyze-stress', async (req: Request, res: Response) => {
    const body = req.body as {
      entries?: Array<{
        id: string;
        sessionTitle: string;
        emotion?: string;
        text: string;
        createdAt: number;
        existingCategory?: string;
      }>;
    };

    const entries = Array.isArray(body.entries) ? body.entries : [];
    const validEntries = entries
      .filter((e) => typeof e.id === 'string' && typeof e.text === 'string' && e.text.trim().length > 0)
      .slice(-60);

    if (validEntries.length === 0) {
      res.status(400).json({ error: '분석할 상담 대화 기록이 아직 없습니다.' });
      return;
    }

    const formattedEntries = validEntries
      .map(
        (e, idx) =>
          `[${idx + 1}] id=${e.id} | 감정=${e.emotion || '미선택'} | 세션="${e.sessionTitle}" | 내용: ${e.text}`
      )
      .join('\n');

    try {
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `다음은 한 교사가 그동안 상담실에서 나눈 모든 발화 목록입니다. 각 발화를 6가지 스트레스 영역으로 정확히 분류하고, 전체 패턴을 분석하여 앞으로 이 선생님을 더욱 깊이 있게 상담하기 위한 맞춤 분석 리포트를 작성해 주세요.\n\n${formattedEntries}`,
          config: {
            systemInstruction: `당신은 교직 소진 전문 임상심리 분석가입니다.
선생님의 실제 상담 기록만을 근거로 분류하고 분석하세요(없는 내용을 지어내지 마세요).

6가지 스트레스 분류 코드:
- complaint: 민원 · 학부모 소통
- admin: 업무 · 행정 공문
- class: 수업 · 평가 부담
- guidance: 생활지도 · 학생 관계
- colleague: 동료 · 조직 관계
- burnout: 개인 소진 · 감정 피로

추천 상담사 ID:
- seoyun: 다정한 선배 교사 (교직 현실 공감, 민원·업무 감정 지지)
- dohyun: 소진 회복 심리상담가 (죄책감·완벽주의 분리, 만성 소진·경계선)
- onyu: 조용한 경청자 (조언 없이 순수한 정서적 곁이 필요할 때)
- jimin: 현실 정리 메이트 (학부모 답장 문구, 거절 표현, 업무 우선순위 정리)

응답 규칙:
1. classifications 배열에는 전달된 모든 발화 id에 대한 primaryCategory, intensity(1~5), triggerKeyword(12자 이내)를 빠짐없이 포함하세요.
2. corePatternSummary는 선생님이 어떤 영역에서 왜 지치고 있는지 따뜻하고 통찰 있게 2~3문장으로 요약하세요.
3. counselingGuidance는 다음 상담 시 AI 상담사가 선생님을 더 잘 위로하고 돕기 위해 꼭 기억해야 할 구체적인 상담 전략을 2~3문장으로 작성하세요.
4. protectiveSuggestions는 선생님의 가장 큰 스트레스 영역에 바로 도움이 되는 현실적이고 다정한 돌봄 제안 3가지를 작성하세요.`,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                classifications: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      primaryCategory: {
                        type: Type.STRING,
                        enum: [...VALID_STRESS_CATEGORIES],
                      },
                      intensity: { type: Type.INTEGER },
                      triggerKeyword: { type: Type.STRING },
                    },
                    required: ['id', 'primaryCategory', 'intensity', 'triggerKeyword'],
                  },
                },
                topCategoryId: {
                  type: Type.STRING,
                  enum: [...VALID_STRESS_CATEGORIES],
                },
                corePatternSummary: { type: Type.STRING },
                recurringTriggers: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                counselingGuidance: { type: Type.STRING },
                recommendedPersonaId: {
                  type: Type.STRING,
                  enum: [...VALID_PERSONA_IDS],
                },
                recommendedPersonaReason: { type: Type.STRING },
                protectiveSuggestions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: [
                'classifications',
                'topCategoryId',
                'corePatternSummary',
                'recurringTriggers',
                'counselingGuidance',
                'recommendedPersonaId',
                'recommendedPersonaReason',
                'protectiveSuggestions',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        classifications?: Array<{
          id: string;
          primaryCategory: string;
          intensity: number;
          triggerKeyword: string;
        }>;
        topCategoryId?: string;
        corePatternSummary?: string;
        recurringTriggers?: string[];
        counselingGuidance?: string;
        recommendedPersonaId?: string;
        recommendedPersonaReason?: string;
        protectiveSuggestions?: string[];
      };

      const safeClassifications = (parsed.classifications ?? []).map((item) => ({
        id: item.id,
        primaryCategory: VALID_STRESS_CATEGORIES.includes(
          item.primaryCategory as (typeof VALID_STRESS_CATEGORIES)[number]
        )
          ? item.primaryCategory
          : 'burnout',
        intensity: Math.min(5, Math.max(1, Math.round(Number(item.intensity) || 3))),
        triggerKeyword: (item.triggerKeyword || '하루의 피로').trim().slice(0, 20),
      }));

      res.json({
        classifications: safeClassifications,
        report: {
          analyzedAt: Date.now(),
          analyzedMessageCount: validEntries.length,
          topCategoryId: VALID_STRESS_CATEGORIES.includes(
            parsed.topCategoryId as (typeof VALID_STRESS_CATEGORIES)[number]
          )
            ? parsed.topCategoryId
            : 'burnout',
          corePatternSummary:
            parsed.corePatternSummary ||
            '최근 대화에서 누적된 피로와 정서적 부담이 반복적으로 나타나고 있습니다.',
          recurringTriggers: Array.isArray(parsed.recurringTriggers)
            ? parsed.recurringTriggers.slice(0, 5)
            : [],
          counselingGuidance:
            parsed.counselingGuidance ||
            '선생님의 감정을 먼저 충분히 수용하고, 과도한 자책에서 벗어날 수 있도록 차분히 지지해 주세요.',
          recommendedPersonaId: VALID_PERSONA_IDS.includes(
            parsed.recommendedPersonaId as (typeof VALID_PERSONA_IDS)[number]
          )
            ? parsed.recommendedPersonaId
            : 'seoyun',
          recommendedPersonaReason:
            parsed.recommendedPersonaReason ||
            '현재 고민의 결을 가장 편안하게 나누실 수 있는 상담사입니다.',
          protectiveSuggestions: Array.isArray(parsed.protectiveSuggestions)
            ? parsed.protectiveSuggestions.slice(0, 3)
            : [],
        },
      });
    } catch (err: unknown) {
      console.error('[api/analyze-stress error]', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Fast gentle session summary / keepsake card (gemini-3.1-flash-lite)
  app.post('/api/session-summary', async (req: Request, res: Response) => {
    const body = req.body as {
      personaName?: string;
      messages?: ChatMessageInput[];
    };

    const messages = Array.isArray(body.messages) ? body.messages : [];
    const personaName = typeof body.personaName === 'string' ? body.personaName : '상담사';

    if (messages.length < 2) {
      res.status(400).json({ error: '갈무리할 대화가 아직 충분하지 않습니다.' });
      return;
    }

    const transcript = messages
      .slice(-20)
      .map((m) => `${m.role === 'user' ? '선생님' : personaName}: ${m.text}`)
      .join('\n\n');

    try {
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: `다음은 지친 교사와 상담사(${personaName})가 나눈 대화입니다. 이 대화를 선생님이 나중에 꺼내 보며 위로받을 수 있도록 따뜻하게 갈무리해 주세요.\n\n${transcript}`,
          config: {
            systemInstruction:
              '당신은 교사의 상담 대화를 따뜻하고 품격 있는 기록으로 갈무리하는 편집자입니다. 과장 없이 진심 어린 한국어로 JSON을 반환하세요.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: '이 대화를 대표하는 차분하고 서정적인 한국어 제목 (18자 이내)',
                },
                summary: {
                  type: Type.STRING,
                  description: '오늘 선생님이 꺼내놓은 마음과 나누었던 위로를 담은 2~3문장의 따뜻한 갈무리',
                },
                keepsakeSentence: {
                  type: Type.STRING,
                  description: '오늘 밤 선생님이 마음속에 간직하면 좋을 단 한 문장의 다정한 위로',
                },
              },
              required: ['title', 'summary', 'keepsakeSentence'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      console.error('[api/session-summary error]', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Bespoke editorial comfort letter generator (gemini-4-hydrogen)
  app.post('/api/comfort-note', async (req: Request, res: Response) => {
    const body = req.body as {
      theme?: string;
      note?: string;
    };

    const theme = typeof body.theme === 'string' && body.theme.trim() ? body.theme.trim() : '하루의 피로와 소진';
    const note = typeof body.note === 'string' ? body.note.trim() : '';

    const prompt = note
      ? `오늘 선생님을 가장 무겁게 만든 주제: "${theme}"\n선생님이 덧붙인 한 줄: "${note}"\n\n이 선생님께 보내는 조용하고 깊은 위로 편지를 써 주세요.`
      : `오늘 선생님을 가장 무겁게 만든 주제: "${theme}"\n\n오늘 하루를 묵묵히 버텨낸 이 선생님께 보내는 조용하고 깊은 위로 편지를 써 주세요.`;

    try {
      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            systemInstruction:
              '당신은 교사의 고단함을 깊이 헤아리는 편지 작가입니다. 훈계나 뻔한 응원 대신, 조용한 저녁 찻잔을 건네듯 담백하고 진심 어린 문장으로 한국어 위로 편지를 씁니다. 각 문단은 2~3문장 길이로 총 3문단 작성하세요.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: {
                  type: Type.STRING,
                  description: '편지의 서정적인 제목 (22자 이내)',
                },
                salutation: {
                  type: Type.STRING,
                  description: '편지 첫인사 (예: 오늘도 교실을 지키신 선생님께)',
                },
                bodyParagraphs: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3개의 담백하고 깊은 위로 문단',
                },
                closingLine: {
                  type: Type.STRING,
                  description: '마음을 놓아주는 따뜻한 끝맺음 한 문장',
                },
              },
              required: ['title', 'salutation', 'bodyParagraphs', 'closingLine'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json(parsed);
    } catch (err: unknown) {
      console.error('[api/comfort-note error]', err);
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`선생님의 쉼표 server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
