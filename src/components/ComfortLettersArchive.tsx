import { useState } from 'react';
import { Check, Copy, Feather, Trash2, X } from 'lucide-react';
import { LETTER_THEMES } from '../data/sanctuaryData';
import { type ComfortLetter } from '../types/counseling';

interface ComfortLettersArchiveProps {
  letters: ComfortLetter[];
  onSaveLetter: (letter: ComfortLetter) => void;
  onDeleteLetter: (id: string) => void;
}

function formatEditorialDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
}

export function ComfortLettersArchive({
  letters,
  onSaveLetter,
  onDeleteLetter,
}: ComfortLettersArchiveProps) {
  const [selectedTheme, setSelectedTheme] = useState(LETTER_THEMES[0].label);
  const [customNote, setCustomNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'letter' | 'session'>('all');
  const [activeLetter, setActiveLetter] = useState<ComfortLetter | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleGenerateLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/comfort-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          theme: selectedTheme,
          note: customNote.trim(),
        }),
      });

      const data = (await res.json()) as {
        title?: string;
        salutation?: string;
        bodyParagraphs?: string[];
        closingLine?: string;
        error?: string;
      };

      if (!res.ok || data.error) {
        setErrorMsg(data.error || '편지를 쓰는 동안 연결이 원활하지 않았습니다.');
        return;
      }

      const newLetter: ComfortLetter = {
        id: `letter_${Date.now()}`,
        source: 'letter',
        title: data.title || '오늘 하루를 건너온 선생님께',
        salutation: data.salutation || '오늘도 교실을 지키신 선생님께,',
        bodyParagraphs:
          Array.isArray(data.bodyParagraphs) && data.bodyParagraphs.length > 0
            ? data.bodyParagraphs
            : ['오늘 하루도 묵묵히 자리를 지켜내시느라 정말 애쓰셨습니다.'],
        closingLine: data.closingLine || '오늘 밤은 부디 편안히 쉬시기를 바랍니다.',
        personaName: '선생님의 쉼표 편지함',
        createdAt: Date.now(),
      };

      onSaveLetter(newLetter);
      setActiveLetter(newLetter);
      setCustomNote('');
    } catch {
      setErrorMsg('네트워크 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyLetter = async (letter: ComfortLetter) => {
    const fullText = [
      letter.title,
      '',
      letter.salutation,
      ...letter.bodyParagraphs,
      '',
      letter.keepsakeSentence ? `— ${letter.keepsakeSentence}` : '',
      letter.closingLine,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(letter.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard denial
    }
  };

  const filteredLetters = letters.filter((item) => {
    if (filter === 'all') return true;
    return item.source === filter;
  });

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
      <div className="border-b border-[#E3E7E1] pb-8">
        <p className="text-xs text-[#647068]">마음 편지함 · 나를 위한 기록</p>
        <h1 className="mt-2.5 font-serif text-3xl leading-[1.35] font-bold text-[#1A241E] text-balance sm:text-4xl">
          지친 밤, 선생님 앞으로 도착한 조용한 편지
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-[1.8] text-[#4C5850] break-keep">
          긴 대화를 나누기조차 버거운 날에는, 오늘 마음을 무겁게 만든 주제 하나만 골라보세요.
          선생님만을 위한 짧은 위로 편지를 정성스럽게 적어드립니다.
        </p>
      </div>

      {/* Letter Composer Card */}
      <section className="mt-8 rounded-2xl border border-[#E3E7E1] bg-white p-6 sm:p-9">
        <form onSubmit={(e) => void handleGenerateLetter(e)} className="space-y-6">
          <div>
            <p className="text-xs font-medium text-[#5B675F]">오늘 가장 무거웠던 마음의 결을 골라주세요</p>
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {LETTER_THEMES.map((theme) => {
                const isSelected = selectedTheme === theme.label;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setSelectedTheme(theme.label)}
                    className={`rounded-xl border p-4 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E4D3B] ${
                      isSelected
                        ? 'border-[#1E4D3B] bg-[#F1F6F2]'
                        : 'border-[#E5E9E3] bg-[#FAFBF9] hover:border-[#C5D1C8] hover:bg-white'
                    }`}
                  >
                    <p className="text-sm font-medium text-[#1D2722]">{theme.label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#647068] break-keep">
                      {theme.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="custom-comfort-note" className="block text-xs font-medium text-[#5B675F]">
              덧붙이고 싶은 한 줄 (비워두셔도 괜찮습니다)
            </label>
            <input
              id="custom-comfort-note"
              type="text"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              maxLength={140}
              placeholder="예: 오늘 학부모 상담 후 아무것도 손에 잡히지 않아요."
              className="mt-2 w-full rounded-xl border border-[#DCE2DC] bg-[#FAFBF9] px-4 py-3 text-sm text-[#1F2723] placeholder:text-[#89948C] focus:border-[#1E4D3B] focus:bg-white focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-[#ECCFC8] bg-[#FDF6F4] px-4 py-2.5 text-xs text-[#8E3524]">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EFF2EE] pt-5">
            <p className="text-xs text-[#737F77]">
              받은 편지는 아래 보관함에 자동으로 저장됩니다.
            </p>
            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1E4D3B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#163B2D] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Feather className="h-4 w-4" />
              {isGenerating ? '편지를 적는 중입니다...' : '위로 편지 받아보기'}
            </button>
          </div>
        </form>
      </section>

      {/* Archive List */}
      <section className="mt-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E3E7E1] pb-4">
          <div className="flex items-baseline gap-2.5">
            <h2 className="font-serif text-xl font-bold text-[#1A241E]">간직한 편지와 대화 갈무리</h2>
            <span className="text-xs text-[#6B776F] tabular-nums">총 {filteredLetters.length}편</span>
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg bg-[#EAEFE9] p-1">
            {[
              { id: 'all', label: '전체' },
              { id: 'letter', label: '위로 편지' },
              { id: 'session', label: '대화 갈무리' },
            ].map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id as 'all' | 'letter' | 'session')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'bg-white text-[#1A2620] shadow-xs' : 'text-[#546159] hover:text-[#1A2620]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredLetters.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#D6DDD7] bg-white/60 px-6 py-14 text-center">
            <p className="font-serif text-base text-[#39453E]">아직 보관된 편지가 없습니다.</p>
            <p className="mt-2 text-xs text-[#6E7A72]">
              위에서 오늘의 위로 편지를 받아보거나, 상담실 대화를 갈무리해 남겨두실 수 있습니다.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {filteredLetters.map((item) => (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3E7E1] bg-white p-6 transition-colors hover:border-[#C5D1C8]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B776F]">
                    <div className="flex items-center gap-1.5">
                      <span>{item.source === 'session' ? '대화 갈무리' : '위로 편지'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatEditorialDate(item.createdAt)}</span>
                    </div>
                    <button
                      type="button"
                      aria-label={`${item.title} 삭제`}
                      onClick={() => onDeleteLetter(item.id)}
                      className="rounded-md p-1 text-[#828E86] hover:bg-[#F5F7F5] hover:text-[#9A3412]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <h3 className="mt-3 font-serif text-lg font-bold text-[#1A241E] break-keep">
                    {item.title}
                  </h3>

                  {item.keepsakeSentence && (
                    <p className="mt-3 font-serif text-sm italic leading-relaxed text-[#1E4D3B] break-keep">
                      “{item.keepsakeSentence}”
                    </p>
                  )}

                  <p className="mt-3 line-clamp-3 text-sm leading-[1.75] text-[#4C5850] break-keep">
                    {item.bodyParagraphs[0]}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-[#EFF2EE] pt-4">
                  <span className="text-xs text-[#737F77]">{item.personaName}</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => void handleCopyLetter(item)}
                      className="inline-flex items-center gap-1 text-xs text-[#59655D] hover:text-[#1E4D3B] whitespace-nowrap"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#1E4D3B]" />
                          복사됨
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          복사
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveLetter(item)}
                      className="text-xs font-medium text-[#1E4D3B] underline underline-offset-4 hover:text-[#143528] whitespace-nowrap"
                    >
                      전문 읽기
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Editorial Reading Modal */}
      {activeLetter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18211C]/45 p-4 backdrop-blur-[2px]"
          onClick={() => setActiveLetter(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeLetter.title}
            onClick={(e) => e.stopPropagation()}
            className="sanctuary-scroll max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DCE2DC] bg-[#FCFDFB] p-7 shadow-2xl sm:p-11"
          >
            <div className="flex items-center justify-between border-b border-[#E7EBE5] pb-4">
              <div className="flex items-center gap-2 text-xs text-[#68746C]">
                <span>{activeLetter.source === 'session' ? '상담 대화 갈무리' : '오늘의 위로 편지'}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{formatEditorialDate(activeLetter.createdAt)}</span>
              </div>
              <button
                type="button"
                aria-label="편지 닫기"
                onClick={() => setActiveLetter(null)}
                className="rounded-lg p-2 text-[#546159] hover:bg-[#EFF3EF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-7">
              <h2 className="font-serif text-2xl leading-snug font-bold text-[#1A241E] break-keep">
                {activeLetter.title}
              </h2>
              <p className="mt-5 font-serif text-base text-[#2D3831]">{activeLetter.salutation}</p>

              <div className="mt-5 space-y-4">
                {activeLetter.bodyParagraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="font-serif text-[15.5px] leading-[1.95] text-[#28312B] break-keep"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              {activeLetter.keepsakeSentence && (
                <div className="my-7 border-y border-[#E5EAE4] py-5 text-center">
                  <p className="font-serif text-lg leading-relaxed text-[#1E4D3B] break-keep">
                    “{activeLetter.keepsakeSentence}”
                  </p>
                </div>
              )}

              <p className="mt-6 font-serif text-[15px] text-[#2D3831] break-keep">
                {activeLetter.closingLine}
              </p>
              <p className="mt-3 text-right text-xs text-[#6B776F]">— {activeLetter.personaName}</p>
            </div>

            <div className="mt-8 flex items-center justify-end gap-3 border-t border-[#E7EBE5] pt-5">
              <button
                type="button"
                onClick={() => void handleCopyLetter(activeLetter)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFD9] bg-white px-4 py-2 text-xs font-medium text-[#37443C] hover:bg-[#F3F6F3]"
              >
                {copiedId === activeLetter.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#1E4D3B]" />
                    복사되었습니다
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    편지 복사하기
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveLetter(null)}
                className="rounded-lg bg-[#1E4D3B] px-4 py-2 text-xs font-medium text-white hover:bg-[#163B2D]"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
