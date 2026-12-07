import { useState } from 'react';
import { Check, Copy, Phone } from 'lucide-react';
import { BOUNDARY_SCRIPTS, SUPPORT_CONTACTS } from '../data/sanctuaryData';

export function RestResources({ onOpenCounseling }: { onOpenCounseling: () => void }) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">
      <div className="border-b border-[#E3E7E1] pb-8">
        <p className="text-xs text-[#647068]">잠시 쉬어가기 · 경계선과 도움의 손길</p>
        <h1 className="mt-2.5 font-serif text-3xl leading-[1.35] font-bold text-[#1A241E] text-balance sm:text-4xl">
          선생님을 지키는 정중한 문장과 전문 지원 안내
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-[1.8] text-[#4C5850] break-keep">
          감정이 소진된 순간에는 정중한 문장 하나 떠올리는 일조차 버겁습니다.
          필요할 때 바로 꺼내 쓰실 수 있는 경계선 문장과, 혼자 버티지 않으셔도 되는 공식 상담 창구를 모았습니다.
        </p>
      </div>

      {/* Section 1: Boundary Scripts */}
      <section className="mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-bold text-[#1A241E]">
            01. 나를 지키는 정중한 경계선 문장집
          </h2>
          <p className="text-xs text-[#6B776F]">상황에 맞게 복사해 수정해서 사용하실 수 있습니다</p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {BOUNDARY_SCRIPTS.map((script) => {
            const isCopied = copiedId === script.id;
            return (
              <article
                key={script.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E3E7E1] bg-white p-6"
              >
                <div>
                  <p className="text-xs text-[#647068]">
                    {script.category} <span aria-hidden="true">·</span> {script.situation}
                  </p>
                  <h3 className="mt-2 font-serif text-lg font-bold text-[#1A241E]">
                    {script.title}
                  </h3>
                  <p className="mt-4 rounded-xl bg-[#F7F9F7] p-4 text-sm leading-[1.85] text-[#2B352F] break-keep">
                    “{script.text}”
                  </p>
                </div>

                <div className="mt-5 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleCopy(script.id, script.text)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8DFD9] bg-white px-3.5 py-2 text-xs font-medium text-[#1E4D3B] transition-colors hover:bg-[#EFF4F0] whitespace-nowrap shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        문장이 복사되었습니다
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        문장 복사하기
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Real Public Support Directory */}
      <section className="mt-14 border-t border-[#E3E7E1] pt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-2xl font-bold text-[#1A241E]">
            02. 혼자 견디지 않아도 되는 공식 상담 창구
          </h2>
          <p className="text-xs text-[#6B776F]">
            이 앱의 AI 대화는 의료적 진단이나 위기 개입을 대신하지 않습니다
          </p>
        </div>

        <div className="mt-6 divide-y divide-[#E6EAE4] rounded-2xl border border-[#E3E7E1] bg-white">
          {SUPPORT_CONTACTS.map((contact) => (
            <div
              key={contact.number}
              className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
            >
              <div className="max-w-2xl">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-serif text-lg font-bold text-[#1A241E]">{contact.name}</h3>
                  <span className="text-xs text-[#68746C]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs text-[#5B675F]">{contact.hours}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#4C5850] break-keep">
                  {contact.description}
                </p>
              </div>

              <a
                href={`tel:${contact.number.replace(/[^0-9]/g, '')}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1E4D3B]/30 bg-[#F2F7F3] px-5 py-2.5 text-sm font-semibold text-[#1E4D3B] transition-colors hover:bg-[#1E4D3B] hover:text-white tabular-nums whitespace-nowrap shrink-0"
              >
                <Phone className="h-4 w-4" />
                {contact.number}
              </a>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#E3E7E1] bg-white p-7 sm:flex-row sm:items-center">
          <div>
            <p className="font-serif text-lg font-bold text-[#1A241E]">
              지금 머릿속이 복잡하다면, 상담실에서 문장을 함께 다듬어 보세요.
            </p>
            <p className="mt-1 text-sm text-[#58645C]">
              현실 정리 메이트 ‘지민’이나 선배 교사 ‘서윤’이 상황에 맞는 답변을 함께 고민해 드립니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCounseling}
            className="rounded-xl bg-[#1E4D3B] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#163B2D] whitespace-nowrap shrink-0"
          >
            상담실로 이동
          </button>
        </div>
      </section>
    </main>
  );
}
