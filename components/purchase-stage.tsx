"use client";

import { useEffect, useRef, useState } from "react";
import { SnowCap } from "./snow-cap";

type TierId = "regular" | "follower";

export function PurchaseStage({ active }: { active: boolean }) {
  const [tier, setTier] = useState<TierId>("regular");
  const [uiVisible, setUiVisible] = useState(false);
  /* 가격 전환 단계 (팔로워 특가 선택 시 순차 진행, 정가 선택 시 0으로 부드럽게 복귀):
     0 = 19,900원 정위치·원래 크기
     1 = 19,900원 제자리에서 작아짐 + 0.5px 취소선
     2 = 화살표(→) 등장
     3 = 14,900원 등장
     4 = 팔로워 5,000원 할인 문구 등장
  */
  const [step, setStep] = useState(0);
  const [submittedTier, setSubmittedTier] = useState<TierId | null>(null);
  const hasEnteredRef = useRef(false);

  useEffect(() => {
    if (!active) {
      hasEnteredRef.current = false;
      const resetT = window.setTimeout(() => {
        setUiVisible(false);
        setTier("regular");
        setStep(0);
        setSubmittedTier(null);
      }, 0);
      return () => window.clearTimeout(resetT);
    }

    const tUi = window.setTimeout(() => setUiVisible(true), 1050);
    return () => window.clearTimeout(tUi);
  }, [active]);

  useEffect(() => {
    if (!active || !uiVisible) return;

    if (tier === "regular") {
      hasEnteredRef.current = true;
      const t0 = window.setTimeout(() => setStep(0), 0);
      return () => window.clearTimeout(t0);
    }

    const baseDelay = hasEnteredRef.current ? 40 : 180;
    hasEnteredRef.current = true;

    const t1 = window.setTimeout(() => setStep(1), baseDelay);
    const t2 = window.setTimeout(() => setStep(2), baseDelay + 200);
    const t3 = window.setTimeout(() => setStep(3), baseDelay + 320);
    const t4 = window.setTimeout(() => setStep(4), baseDelay + 480);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [active, uiVisible, tier]);

  return (
    <div
      aria-hidden={!active}
      inert={!active ? true : undefined}
      className={`fixed inset-0 z-20 transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        active ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
      }`}
    >
      {/* 좌측(데스크탑) / 하단(모바일) 은은한 비네팅 — 눈사람과 바닥 빛은 가리지 않음 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050608]/94 via-[#050608]/68 via-48% to-transparent md:bg-gradient-to-r md:from-[#050608]/88 md:via-[#050608]/46 md:via-44% md:to-transparent"
      />

      <div className="relative flex h-full w-full items-end overflow-y-auto pt-[var(--seolgil-header-h)] md:items-center">
        <div
          className={`hero-copy mx-auto w-full max-w-5xl px-[clamp(22px,6vw,48px)] pb-[clamp(42px,7.5vh,78px)] md:pb-[4.5rem] ${
            uiVisible ? "is-revealed" : ""
          }`}
        >
          <div className="mx-auto w-full max-w-[30.5rem] md:mx-0">
            <p
              className="hero-line text-[10.5px] font-medium uppercase tracking-[0.28em] text-[#9b958a]"
              style={{ "--d": "0ms" } as React.CSSProperties}
            >
              Seolgil · 작품 이름
            </p>
            <h2
              className="hero-line mt-2.5 text-[clamp(1.55rem,4.6vw,2.15rem)] font-light tracking-[-0.025em] text-[#f5f1ea]"
              style={{ "--d": "180ms" } as React.CSSProperties}
            >
              첫눈
            </h2>

            {/* 상단 가격 전환: 정가 선택 시 19,900원 그대로 유지, 팔로워 할인 선택 시 제자리 축소·0.5px 취소선 → 화살표 → 14,900원 → 팔로워 5,000원 할인 */}
            <div
              className="hero-line mt-3.5 h-8"
              style={{ "--d": "360ms" } as React.CSSProperties}
            >
              <div className="flex h-full items-center whitespace-nowrap tabular-nums">
                <span
                  className="relative inline-block origin-left text-[clamp(1.24rem,3.6vw,1.46rem)] font-light leading-none tracking-tight transition-[transform,color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transform: step >= 1 ? "scale(0.84)" : "scale(1)",
                    color: step >= 1 ? "rgba(245,241,234,0.34)" : "#f5f1ea",
                  }}
                >
                  19,900원
                  <span
                    aria-hidden
                    style={{
                      position: "absolute",
                      left: "-1px",
                      right: "-1px",
                      top: "54%",
                      height: "1px",
                      background: "rgba(245,241,234,0.58)",
                      transformOrigin: "left center",
                      transform:
                        step >= 1
                          ? "translateY(-50%) scaleY(0.5) scaleX(1)"
                          : "translateY(-50%) scaleY(0.5) scaleX(0)",
                      transition: "transform 1440ms cubic-bezier(0.35,0.15,0.3,1)",
                    }}
                  />
                </span>

                <div className="-ml-1 inline-flex items-center gap-2.5 leading-none">
                  <span
                    className="inline-flex translate-y-[0.06em] items-center text-[0.98rem] font-light leading-none text-[#8f8a80] transition-opacity duration-500 ease-out"
                    style={{ opacity: step >= 2 ? 1 : 0 }}
                  >
                    →
                  </span>
                  <div className="inline-flex items-end gap-2 leading-none">
                    <span
                      className="text-[clamp(1.3rem,3.8vw,1.56rem)] font-normal leading-none tracking-tight text-[#f7f3eb] transition-[opacity,transform,filter] duration-[1850ms] ease-[cubic-bezier(0.35,0.15,0.3,1)]"
                      style={{
                        opacity: step >= 3 ? 1 : 0,
                        transform: step >= 3 ? "translateX(0)" : "translateX(28px)",
                        filter: step >= 3 ? "blur(0px)" : "blur(3px)",
                      }}
                    >
                      14,900원
                    </span>
                    <span
                      className="pb-[1px] text-[11px] font-normal leading-none tracking-[0.04em] text-[#a79c8b] transition-[opacity,transform,filter] duration-[1950ms] ease-[cubic-bezier(0.35,0.15,0.3,1)]"
                      style={{
                        opacity: step >= 4 ? 1 : 0,
                        transform: step >= 4 ? "translateX(0)" : "translateX(32px)",
                        filter: step >= 4 ? "blur(0px)" : "blur(3px)",
                      }}
                    >
                      팔로워 5,000원 할인
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 얇은 헤어라인으로 나뉜 다크 글라스 2단 선택 컨테이너 (부드러운 전환) */}
            <div
              className="hero-line mt-6 overflow-hidden rounded-2xl border border-white/[0.11] bg-[#0a0b0e]/60 backdrop-blur-md divide-y divide-white/[0.08]"
              style={{ "--d": "540ms" } as React.CSSProperties}
            >
              {/* 위쪽: 정가 */}
              <button
                type="button"
                onClick={() => {
                  setTier("regular");
                  setSubmittedTier(null);
                }}
                className={`flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left transition-[background-color,color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  tier === "regular" ? "bg-white/[0.06]" : "bg-transparent hover:bg-white/[0.025]"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      tier === "regular" ? "border-[#f3eee5]" : "border-white/25"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full bg-[#f3eee5] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        tier === "regular" ? "scale-100" : "scale-0"
                      }`}
                    />
                  </span>
                  <div>
                    <span
                      className={`block text-[13.5px] font-normal tracking-tight transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        tier === "regular" ? "text-[#f5f1ea]" : "text-white/60"
                      }`}
                    >
                      정가로 구매하기
                    </span>
                    <span className="mt-0.5 block text-[11px] font-light text-[#7e7970]">
                      단품 기본 구성
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[13.5px] font-normal tabular-nums transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    tier === "regular" ? "text-[#f5f1ea]" : "text-white/50"
                  }`}
                >
                  19,900원
                </span>
              </button>

              {/* 아래쪽: 팔로워 5천원 할인 특가 */}
              <button
                type="button"
                onClick={() => {
                  setTier("follower");
                  setSubmittedTier(null);
                }}
                className={`flex w-full cursor-pointer items-center justify-between px-5 py-4 text-left transition-[background-color,color] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  tier === "follower" ? "bg-white/[0.06]" : "bg-transparent hover:bg-white/[0.025]"
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      tier === "follower" ? "border-[#f3eee5]" : "border-white/25"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full bg-[#f3eee5] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        tier === "follower" ? "scale-100" : "scale-0"
                      }`}
                    />
                  </span>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span
                        className={`text-[13.5px] font-normal tracking-tight transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          tier === "follower" ? "text-[#f5f1ea]" : "text-white/60"
                        }`}
                      >
                        팔로워 할인가로 구매하기
                      </span>
                      <span className="text-[11px] font-normal text-[#b4a792]">5,000원 할인</span>
                    </div>
                    <span className="mt-0.5 block text-[11px] font-light text-[#8b857b]">
                      팔로워 전용 혜택
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[13.5px] font-normal tabular-nums transition-colors duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    tier === "follower" ? "text-[#f5f1ea]" : "text-white/50"
                  }`}
                >
                  14,900원
                </span>
              </button>
            </div>

            {/* 초반 메인 히어로와 동일한 다크 시그니처 버튼 + 부드러운 텍스트 크로스페이드 */}
            <div
              className="hero-line mt-8"
              style={{ "--d": "720ms" } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={() => setSubmittedTier(tier)}
                className="relative flex h-[48px] w-full cursor-pointer items-center justify-center rounded-full border border-[#a3b0bf]/25 bg-white/[0.02] px-7 text-[13px] font-medium tracking-[0.04em] text-[#e9e3d8] shadow-[0_0_16px_0px_rgba(245,224,190,0.028)] transition-[background-color,border-color,box-shadow,transform] duration-500 hover:border-[#bfc8d4]/40 hover:bg-white/[0.06] hover:shadow-[0_0_20px_0px_rgba(245,224,190,0.055)] active:scale-[0.985]"
              >
                <SnowCap variant="dark" seed={1.6} />
                <span className="relative grid place-items-center">
                  <span
                    className={`col-start-1 row-start-1 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      tier === "follower"
                        ? "opacity-100 blur-0"
                        : "pointer-events-none opacity-0 blur-[3px]"
                    }`}
                  >
                    14,900원 · 팔로워 할인가로 구매하기
                  </span>
                  <span
                    className={`col-start-1 row-start-1 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      tier === "regular"
                        ? "opacity-100 blur-0"
                        : "pointer-events-none opacity-0 blur-[3px]"
                    }`}
                  >
                    19,900원 · 정가로 구매하기
                  </span>
                </span>
              </button>

              {submittedTier && (
                <p className="mt-3 text-center text-[11.5px] font-light text-[#b5afa3]">
                  {submittedTier === "follower"
                    ? "팔로워 특가(14,900원)가 선택되었습니다."
                    : "정가(19,900원)가 선택되었습니다."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
