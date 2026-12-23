"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { type ActiveView, useViewNav } from "./view-context";

const HEADER_H = "var(--seolgil-header-h)" as const;

const NAV_ITEMS: { en: string; ko: string; view: ActiveView }[] = [
  { en: "Shop", ko: "스노우볼 보기", view: "piece" },
  { en: "Purchase", ko: "구매하기", view: "purchase" },
  { en: "Order Lookup", ko: "주문 조회", view: "lookup" },
  { en: "Support", ko: "고객센터", view: "support" },
];

const PANEL_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
const PANEL_MS = 840;
const STAGGER_MS = 160;
const ITEM_TRANSITION_MS = 800;
const CLOSE_STAGGER_MS = 110;

export function SiteHeader() {
  const { activeView, openView, goHome } = useViewNav();
  const isBackMode = activeView !== "home";
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [isLeavingBack, setIsLeavingBack] = useState(false);
  const prevIsBackMode = useRef(false);

  const requestClose = useCallback(() => {
    setOpen(false);
  }, []);

  const toggle = useCallback(() => {
    setOpen((v) => !v);
  }, []);

  useEffect(() => {
    if (isBackMode) {
      const t = setTimeout(() => setOpen(false), 0);
      return () => clearTimeout(t);
    }
  }, [isBackMode]);

  useEffect(() => {
    if (isBackMode) {
      const t = setTimeout(() => setIsLeavingBack(false), 0);
      prevIsBackMode.current = true;
      return () => clearTimeout(t);
    } else if (prevIsBackMode.current && !isBackMode) {
      const t1 = setTimeout(() => setIsLeavingBack(true), 0);
      const t2 = setTimeout(() => setIsLeavingBack(false), 980);
      prevIsBackMode.current = false;
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    prevIsBackMode.current = isBackMode;
  }, [isBackMode]);

  const handleBurgerClick = useCallback(() => {
    if (isBackMode) {
      goHome();
    } else {
      toggle();
    }
  }, [isBackMode, goHome, toggle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [requestClose]);

  return (
    <>
      <header
        className={`site-header fixed top-0 right-0 left-0 z-50 flex h-[var(--seolgil-header-h)] items-center justify-center transition-[background-color,backdrop-filter] duration-700 ${
          open || isBackMode ? "bg-[rgba(7,8,10,0.78)] backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <button
          type="button"
          aria-label={isBackMode ? "뒤로가기" : open ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={isBackMode ? undefined : open}
          aria-controls={isBackMode ? undefined : panelId}
          onClick={handleBurgerClick}
          className="absolute top-1/2 left-[clamp(16px,5vw,40px)] flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center md:left-[clamp(28px,2.5vw,80px)] md:size-12"
        >
          <span className="relative block h-4 w-[22px] md:h-[18px] md:w-[26px]">
            <span
              className="seolgil-burger-line seolgil-burger-line--top"
              data-open={!isBackMode && open}
              data-back={isBackMode || undefined}
              data-back-leaving={isLeavingBack || undefined}
            />
            <span
              className="seolgil-burger-line seolgil-burger-line--mid"
              data-open={!isBackMode && open}
              data-back={isBackMode || undefined}
            />
            <span
              className="seolgil-burger-line seolgil-burger-line--bot"
              data-open={!isBackMode && open}
              data-back={isBackMode || undefined}
              data-back-leaving={isLeavingBack || undefined}
            />
          </span>
        </button>

        <a
          href="/"
          className="absolute top-1/2 right-[clamp(22px,6vw,48px)] -translate-y-1/2 text-[0.9625rem] font-semibold tracking-[0.22em] uppercase text-[var(--header-fg)] md:right-[clamp(36px,3.2vw,88px)]"
          onClick={(e) => {
            e.preventDefault();
            setOpen(false);
            goHome();
          }}
        >
          SEOLGIL
        </a>
      </header>

      <div
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        className="fixed right-0 left-0 z-40 flex flex-col bg-[#08090b] shadow-[0_12px_40px_rgba(0,0,0,0.4)] motion-reduce:transition-none"
        inert={!open ? true : undefined}
        style={{
          top: HEADER_H,
          height: `calc(100dvh - ${HEADER_H})`,
          transitionProperty: "transform, opacity",
          transitionDuration: `${PANEL_MS}ms`,
          transitionTimingFunction: PANEL_EASE,
          transform: open ? "translateY(0)" : "translateY(-100%)",
          opacity: open ? 1 : 0,
          pointerEvents: open ? "auto" : "none",
        }}
      >
        <nav
          className="flex min-h-0 flex-1 flex-col justify-between overflow-y-auto overscroll-contain px-[clamp(24px,8vw,52px)] pt-[clamp(36px,8vw,72px)] pb-[clamp(24px,6vw,48px)]"
          aria-label="주요 메뉴"
        >
          <ul className="flex flex-col gap-[clamp(31px,7.7vw,57px)]">
            {NAV_ITEMS.map((item, i) => (
              <li key={item.en}>
                <button
                  type="button"
                  className="group block w-full cursor-pointer text-left transition-[transform,opacity] ease-out"
                  style={{
                    transform: open ? "translateY(0)" : "translateY(-20px)",
                    opacity: open ? 1 : 0,
                    transitionDuration: `${ITEM_TRANSITION_MS}ms`,
                    transitionDelay: open
                      ? `${i * STAGGER_MS}ms`
                      : `${(NAV_ITEMS.length - 1 - i) * CLOSE_STAGGER_MS}ms`,
                  }}
                  onClick={() => {
                    requestClose();
                    openView(item.view);
                  }}
                >
                  <span className="block text-[clamp(0.95rem,2.736vw,1.1rem)] font-semibold tracking-tight text-[#ece7dd] transition-colors group-hover:text-white">
                    {item.en}
                  </span>
                  <span className="mt-1 block text-[clamp(0.75rem,2.052vw,0.85rem)] font-normal text-[#8a8e95]">
                    {item.ko}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="pt-8 text-[11px] tracking-[0.2em] text-[#6d7076]">
            © {new Date().getFullYear()} SEOLGIL
          </p>
        </nav>
      </div>
    </>
  );
}
