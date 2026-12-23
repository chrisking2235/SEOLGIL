"use client";

import Image from "next/image";
import { SnowIntroHero } from "@/components/snow-intro-hero";
import { PurchaseStage } from "@/components/purchase-stage";
import { useViewNav } from "@/components/view-context";

const DETAILS = [
  "하나씩 손으로 맞추고 조립한 미니어처 가로등",
  "스위치를 켜면 번지는 따뜻한 전구색 불빛",
  "손목 한 번의 흔듦으로 다시 내리는 눈보라",
];

export default function HomePage() {
  const { activeView, openView, goHome } = useViewNav();
  const isModalOpen = activeView !== "home" && activeView !== "purchase";

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden">
      <SnowIntroHero />

      <PurchaseStage active={activeView === "purchase"} />

      {/* 클릭으로 전환되는 단일 컨테이너 오버레이 */}
      <div
        aria-hidden={!isModalOpen}
        inert={!isModalOpen ? true : undefined}
        className={`fixed inset-0 z-30 overflow-y-auto overscroll-contain bg-[#060708]/94 pt-[var(--seolgil-header-h)] backdrop-blur-lg transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isModalOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none translate-y-3 opacity-0"
        }`}
      >
        {activeView === "piece" && (
          <div className="mx-auto flex min-h-full w-full max-w-6xl items-center px-[clamp(22px,6vw,48px)] py-[clamp(28px,5vh,56px)]">
            <div className="grid w-full items-center gap-[clamp(28px,5vw,76px)] md:grid-cols-2">
              <div className="relative mx-auto w-full max-w-[330px] sm:max-w-[360px]">
                <div
                  aria-hidden
                  className="pointer-events-none absolute -inset-[10%] rounded-full bg-[radial-gradient(closest-side,rgba(255,214,150,0.14),transparent)]"
                />
                <div className="relative overflow-hidden rounded-[4px] ring-1 ring-white/[0.1]">
                  <Image
                    src="/images/snowglobe.jpg"
                    alt="설길 가로등 스노우볼 — 불 켜진 가로등 아래로 눈이 내리는 모습"
                    width={582}
                    height={960}
                    sizes="(min-width: 768px) 360px, 82vw"
                    className="block max-h-[58dvh] w-full object-cover"
                  />
                </div>
              </div>

              <div>
                <p className="text-[clamp(10px,2.5vw,11.5px)] font-medium uppercase tracking-[0.28em] text-[#9d968a]">
                  Seolgil · 작품 이름
                </p>
                <h2 className="mt-4 text-[clamp(1.55rem,4.8vw,2.4rem)] font-light leading-[1.25] tracking-[-0.02em] text-[#f3eee5]">
                  첫눈
                  <span className="mt-2 block text-[clamp(0.88rem,2.4vw,1.02rem)] font-normal tracking-[0.06em] text-[#9d968a]">
                    First Snow · 가로등 스노우볼
                  </span>
                </h2>
                <p className="mt-6 max-w-md break-keep text-[clamp(0.86rem,2.5vw,0.96rem)] font-light leading-[1.9] text-[#b4aea2]">
                  불을 켜는 순간, 책상 한쪽에서 작은 겨울이 깨어납니다.
                  기울어진 가로등 아래로 흩날리는 눈을 바라보고 있으면,
                  서둘러 끄고 잠들려던 방 안의 시간이 조금 천천히 흐르기 시작합니다.
                </p>
                <ul className="mt-7 flex max-w-md flex-col border-t border-white/[0.08]">
                  {DETAILS.map((d) => (
                    <li
                      key={d}
                      className="flex items-center gap-4 border-b border-white/[0.08] py-3.5 text-[clamp(0.82rem,2.4vw,0.9rem)] font-light text-[#d4cdc1]"
                    >
                      <span className="h-1 w-1 shrink-0 rounded-full bg-[#ffd9a0] shadow-[0_0_10px_2px_rgba(255,214,150,0.45)]" />
                      {d}
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openView("purchase")}
                    className="inline-flex cursor-pointer items-center rounded-full bg-[#f3eee5] px-6 py-2.5 text-[12px] font-medium tracking-[0.08em] text-[#0b0b0c] transition-colors hover:bg-white"
                  >
                    구매하기
                  </button>
                  <button
                    type="button"
                    onClick={() => openView("story")}
                    className="inline-flex cursor-pointer items-center rounded-full border border-white/15 px-5 py-2.5 text-[12px] font-normal text-[#c8c1b5] transition-colors hover:border-white/35 hover:text-[#f3eee5]"
                  >
                    만든 이유 보기 →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeView === "story" && (
          <div className="relative mx-auto flex min-h-full w-full max-w-2xl flex-col justify-center px-[clamp(22px,6vw,48px)] py-12 text-center">
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/3 h-64 w-[min(680px,100vw)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(closest-side,rgba(255,214,150,0.08),transparent)]"
            />
            <p className="relative text-[10.5px] font-medium uppercase tracking-[0.34em] text-[#9b9589]">
              Why We Made It
            </p>
            <h2 className="relative mt-6 break-keep text-[clamp(1.3rem,4.4vw,2rem)] font-light leading-[1.75] tracking-[-0.01em] text-[#ede7dc]">
              밤이 깊을수록 작은 불빛 하나가 오래 남습니다.
              <br />
              내 책상 한켠에도, 그런 밤 하나쯤은 켜 두고 싶었습니다.
            </h2>
            <p className="relative mx-auto mt-8 max-w-md break-keep text-[clamp(0.86rem,2.5vw,0.96rem)] font-light leading-[1.95] text-[#a9a398]">
              가로등 기둥의 각도부터 눈이 가라앉는 속도까지 수십 번을 다시 맞췄습니다.
              유리 안에 갇힌 것은 모형이 아니라, 겨울밤 잠시 걸음을 멈추게 하던 그 순간입니다.
            </p>
            <p className="relative mt-10 text-[11px] font-medium tracking-[0.36em] text-[#9b9589]">
              — 설길
            </p>
            <div className="relative mt-10 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => openView("piece")}
                className="inline-flex cursor-pointer items-center rounded-full bg-[#f3eee5] px-6 py-2.5 text-[12px] font-medium tracking-[0.08em] text-[#0b0b0c] transition-colors hover:bg-white"
              >
                스노우볼 보기
              </button>
              <button
                type="button"
                onClick={goHome}
                className="inline-flex cursor-pointer items-center rounded-full border border-white/18 px-6 py-2.5 text-[12px] font-medium tracking-[0.08em] text-[#d9d2c6] transition-colors hover:border-white/40"
              >
                첫 화면으로
              </button>
            </div>
          </div>
        )}

        {(activeView === "lookup" || activeView === "support") && (
          <div className="mx-auto flex min-h-full w-full max-w-xl flex-col justify-center px-[clamp(22px,6vw,48px)] py-12 text-center">
            <p className="text-[10.5px] font-medium uppercase tracking-[0.34em] text-[#9b9589]">
              {activeView === "lookup" ? "Order Lookup" : "Support"}
            </p>
            <h2 className="mt-5 text-[clamp(1.4rem,4vw,2rem)] font-light text-[#f3eee5]">
              {activeView === "lookup" ? "주문 조회" : "고객센터"}
            </h2>
            <p className="mt-5 break-keep text-[clamp(0.86rem,2.5vw,0.96rem)] font-light leading-[1.9] text-[#a9a398]">
              {activeView === "lookup"
                ? "첫 번째 에디션 출고 시작과 함께 주문 번호 조회 기능이 이곳에 연결됩니다."
                : "제품 제작 및 주문 관련 문의 창구가 이곳에 연결될 예정입니다."}
            </p>
            <div className="mt-9 flex justify-center">
              <button
                type="button"
                onClick={goHome}
                className="inline-flex cursor-pointer items-center rounded-full border border-white/20 px-6 py-2.5 text-[12px] font-medium tracking-[0.08em] text-[#e9e3d8] transition-colors hover:border-white/45"
              >
                첫 화면으로
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
