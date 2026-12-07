import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { TEA_DESK_IMAGE } from '../data/sanctuaryData';
import { ResilientImage } from './ResilientImage';

interface BreathPhase {
  key: 'inhale' | 'hold' | 'exhale';
  label: string;
  guidance: string;
  seconds: number;
}

interface BreathPattern {
  id: 'classroom' | 'deep';
  name: string;
  rhythmLabel: string;
  description: string;
  phases: BreathPhase[];
}

const BREATH_PATTERNS: BreathPattern[] = [
  {
    id: 'classroom',
    name: '교실 밖 4-4-6 호흡',
    rhythmLabel: '들이쉬기 4초 · 멈추기 4초 · 내쉬기 6초',
    description: '민원 통화나 격한 생활지도 직후, 빠르게 뛰는 심장을 차분히 가라앉히는 안정 호흡입니다.',
    phases: [
      { key: 'inhale', label: '천천히 들이쉬기', guidance: '코끝으로 고요한 공기가 들어옵니다', seconds: 4 },
      { key: 'hold', label: '잠시 머무르기', guidance: '어깨와 턱에 들어간 힘을 살며시 풀어봅니다', seconds: 4 },
      { key: 'exhale', label: '길게 내쉬기', guidance: '오늘의 긴장을 숨결에 실어 바깥으로 보냅니다', seconds: 6 },
    ],
  },
  {
    id: 'deep',
    name: '퇴근 후 4-7-8 이완 호흡',
    rhythmLabel: '들이쉬기 4초 · 멈추기 7초 · 내쉬기 8초',
    description: '퇴근 후에도 학교 생각이 멈추지 않을 때, 신경계를 깊이 이완시켜 잠들기 편하게 돕습니다.',
    phases: [
      { key: 'inhale', label: '깊이 들이쉬기', guidance: '가슴이 아니라 배가 천천히 부풀어 오릅니다', seconds: 4 },
      { key: 'hold', label: '고요히 머무르기', guidance: '지금 이 순간만큼은 아무도 돌보지 않아도 됩니다', seconds: 7 },
      { key: 'exhale', label: '천천히 비워내기', guidance: '입술 사이로 길고 부드럽게 숨을 끝까지 비웁니다', seconds: 8 },
    ],
  },
];

const GROUNDING_WHISPERS = [
  '지금 이 방 안에는 종소리도, 울리는 전화기도 없습니다.',
  '오늘의 수업과 민원은 이미 지나간 시간입니다. 지금 여기의 선생님은 안전합니다.',
  '모든 아이와 학부모를 완벽하게 만족시킬 수 있는 사람은 세상에 없습니다.',
  '잠시 멈춰 숨을 고르는 일은 게으름이 아니라, 내일의 나를 지키는 가장 정직한 돌봄입니다.',
];

function playSoftBell(audioCtxRef: React.MutableRefObject<AudioContext | null>, freq: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.06, ctx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.4);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.45);
  } catch {
    // ignore audio restrictions
  }
}

export function BreathingSanctuary({ onReturnToChat }: { onReturnToChat: () => void }) {
  const [patternId, setPatternId] = useState<'classroom' | 'deep'>('classroom');
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(BREATH_PATTERNS[0].phases[0].seconds);
  const [completedCycles, setCompletedCycles] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const pattern = BREATH_PATTERNS.find((p) => p.id === patternId) ?? BREATH_PATTERNS[0];
  const currentPhase = pattern.phases[phaseIndex] ?? pattern.phases[0];

  const handleSelectPattern = (nextId: 'classroom' | 'deep') => {
    const nextPattern = BREATH_PATTERNS.find((p) => p.id === nextId) ?? BREATH_PATTERNS[0];
    setPatternId(nextId);
    setIsRunning(false);
    setPhaseIndex(0);
    setSecondsLeft(nextPattern.phases[0].seconds);
  };

  const handleReset = () => {
    setIsRunning(false);
    setPhaseIndex(0);
    setSecondsLeft(pattern.phases[0].seconds);
    setCompletedCycles(0);
  };

  useEffect(() => {
    if (!isRunning) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) {
          return prev - 1;
        }
        setPhaseIndex((currIdx) => {
          const nextIdx = (currIdx + 1) % pattern.phases.length;
          if (nextIdx === 0) {
            setCompletedCycles((c) => c + 1);
          }
          if (soundEnabled) {
            const freqs = [396, 432, 329.6];
            playSoftBell(audioCtxRef, freqs[nextIdx] ?? 396);
          }
          setSecondsLeft(pattern.phases[nextIdx].seconds);
          return nextIdx;
        });
        return 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isRunning, pattern, soundEnabled]);

  const orbScale = !isRunning
    ? 'scale-95'
    : currentPhase.key === 'inhale'
      ? 'scale-110'
      : currentPhase.key === 'hold'
        ? 'scale-110'
        : 'scale-90';

  const whisperText = GROUNDING_WHISPERS[completedCycles % GROUNDING_WHISPERS.length];

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
      <div className="border-b border-[#E3E7E1] pb-8">
        <p className="text-xs text-[#647068]">오늘의 호흡 · 3분 마음 진정</p>
        <h1 className="mt-2.5 font-serif text-3xl leading-[1.35] font-bold text-[#1A241E] text-balance sm:text-4xl">
          가슴이 답답할 때, 말보다 먼저 숨을 놓아주세요
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-[1.8] text-[#4C5850] break-keep">
          하루 종일 목소리를 높이고 감정을 삼키다 보면 숨이 얕아집니다.
          상담을 시작하기 전이나 퇴근 직후, 세 번만 천천히 호흡의 리듬을 따라가 보세요.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-xl bg-[#EAEFE9] p-1">
          {BREATH_PATTERNS.map((item) => {
            const active = item.id === pattern.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPattern(item.id)}
                className={`rounded-lg px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#1A2620] shadow-[0_1px_2px_rgba(20,36,28,0.08)]'
                    : 'text-[#526057] hover:text-[#1A2620]'
                }`}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) playSoftBell(audioCtxRef, 396);
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-[#DCE2DC] bg-white px-3.5 py-2 text-xs font-medium text-[#3B4840] transition-colors hover:bg-[#F3F6F3] whitespace-nowrap shrink-0"
        >
          {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#1E4D3B]" /> : <VolumeX className="h-3.5 w-3.5" />}
          {soundEnabled ? '호흡 전환 종소리 켜짐' : '호흡 전환 종소리 꺼짐'}
        </button>
      </div>

      {/* Main 2-Column Sanctuary Split */}
      <div className="mt-6 grid items-stretch gap-8 lg:grid-cols-12">
        {/* Left: Breathing Instrument */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E3E7E1] bg-white p-8 sm:p-10 lg:col-span-7">
          <div className="flex items-center justify-between text-xs text-[#647068]">
            <span>{pattern.rhythmLabel}</span>
            <span className="tabular-nums">완료한 호흡 {completedCycles}회</span>
          </div>

          <div className="my-10 flex flex-col items-center justify-center">
            <div className="relative flex h-60 w-60 items-center justify-center sm:h-64 sm:w-64">
              {/* Outer concentric ring */}
              <div
                className={`absolute inset-0 rounded-full border border-[#1E4D3B]/15 bg-[#EDF3EE]/70 transition-transform duration-[3800ms] ease-in-out ${orbScale}`}
              />
              {/* Inner calm circle */}
              <div
                className={`relative flex h-44 w-44 flex-col items-center justify-center rounded-full border border-[#1E4D3B]/25 bg-white shadow-[0_6px_28px_rgba(30,77,59,0.06)] transition-transform duration-[3800ms] ease-in-out ${orbScale}`}
              >
                <span className="font-serif text-4xl font-bold text-[#1E4D3B] tabular-nums">
                  {secondsLeft}
                </span>
                <span className="mt-1.5 text-sm font-medium text-[#2A3730]">
                  {isRunning ? currentPhase.label : '준비되셨을 때'}
                </span>
              </div>
            </div>

            <p className="mt-7 max-w-md text-center font-serif text-base leading-relaxed text-[#2C3630] break-keep">
              {isRunning ? currentPhase.guidance : pattern.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 border-t border-[#EFF2EE] pt-6">
            <button
              type="button"
              onClick={() => {
                if (!isRunning && soundEnabled) {
                  playSoftBell(audioCtxRef, 396);
                }
                setIsRunning((prev) => !prev);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E4D3B] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#163B2D] whitespace-nowrap shrink-0"
            >
              {isRunning ? (
                <>
                  <Pause className="h-4 w-4" />
                  잠시 멈추기
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" />
                  호흡 시작하기
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE2DC] bg-white px-4 py-2.5 text-sm font-medium text-[#46524A] transition-colors hover:bg-[#F5F7F5] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" />
              처음부터
            </button>
          </div>
        </div>

        {/* Right: Stillness Editorial Companion */}
        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#E3E7E1] bg-white lg:col-span-5">
          <div className="h-56 w-full overflow-hidden border-b border-[#EAECE8] sm:h-64">
            <ResilientImage
              src={TEA_DESK_IMAGE}
              alt="창가 나무 그늘 아래 따뜻한 찻잔과 펼쳐진 공책"
              fallbackLabel="고요한 오후의 찻잔"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="flex flex-1 flex-col justify-between p-7 sm:p-8">
            <div>
              <p className="text-xs text-[#6A766E]">잠시 멈춤의 문장</p>
              <blockquote className="mt-3 font-serif text-xl leading-[1.65] text-[#1E2A23] break-keep">
                “{whisperText}”
              </blockquote>
            </div>

            <div className="mt-8 border-t border-[#EFF2EE] pt-6">
              <p className="text-sm leading-relaxed text-[#556159] break-keep">
                숨이 조금 가라앉으셨다면, 마음속에 남아 있는 이야기를 상담실에 조용히 꺼내놓으셔도 좋습니다.
              </p>
              <button
                type="button"
                onClick={onReturnToChat}
                className="mt-4 inline-flex items-center text-sm font-medium text-[#1E4D3B] underline underline-offset-4 hover:text-[#143528]"
              >
                상담실로 돌아가기 →
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
