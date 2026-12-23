"use client";

import { useEffect, useId, useRef, useState } from "react";

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function pillTopY(x: number, w: number, r: number): number {
  if (x < r) {
    const dx = r - x;
    return r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  if (x > w - r) {
    const dx = x - (w - r);
    return r - Math.sqrt(Math.max(0, r * r - dx * dx));
  }
  return 0;
}

/** 둥근 알약 버튼의 실제 픽셀 너비·높이·반지름에 밀착해 얹히는 눈 능선 */
export function SnowCap({
  variant = "dark",
  seed = 0,
}: {
  variant?: "light" | "dark";
  seed?: number;
}) {
  const gradId = useId();
  const hiId = useId();
  const wrapRef = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    const parent = wrapRef.current?.parentElement;
    if (!parent) return;
    const measure = () => {
      const rect = parent.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize((prev) =>
          prev && Math.abs(prev.w - rect.width) < 0.5 && Math.abs(prev.h - rect.height) < 0.5
            ? prev
            : { w: rect.width, h: rect.height },
        );
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, []);

  if (!size) {
    return <span ref={wrapRef} aria-hidden className="pointer-events-none absolute inset-0" />;
  }

  const { w, h } = size;
  const r = h / 2;
  const xStart = Math.max(1.5, r - r * 0.85);
  const xEnd = w - xStart;
  const steps = 44;
  const topPts: [number, number][] = [];
  const botPts: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = lerp(xStart, xEnd, t);
    const yBase = pillTopY(x, w, r);
    const env = Math.pow(Math.sin(Math.PI * t), 0.52);
    const wave =
      0.66 +
      0.13 * Math.sin(t * Math.PI * 2.7 + seed) +
      0.11 * Math.sin(t * Math.PI * 6.4 + seed * 1.9) +
      0.06 * Math.sin(t * Math.PI * 11.8 + seed * 0.6) +
      0.04 * Math.sin(t * Math.PI * 19.2 + seed * 3.1);
    const thick = env * wave * 3.6;
    topPts.push([x, yBase - thick + 0.55]);
    botPts.push([x, yBase + 0.9 + 0.55 * env]);
  }

  const buildSmooth = (pts: [number, number][]) => {
    let d = `M ${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
      const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
      d += ` Q ${pts[i][0].toFixed(2)} ${pts[i][1].toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
    }
    const last = pts[pts.length - 1];
    return `${d} L ${last[0].toFixed(2)} ${last[1].toFixed(2)}`;
  };

  const botRev = [...botPts].reverse();
  let snowPath = buildSmooth(topPts);
  for (let i = 0; i < botRev.length - 1; i++) {
    const mx = (botRev[i][0] + botRev[i + 1][0]) * 0.5;
    const my = (botRev[i][1] + botRev[i + 1][1]) * 0.5;
    snowPath += ` Q ${botRev[i][0].toFixed(2)} ${botRev[i][1].toFixed(2)} ${mx.toFixed(2)} ${my.toFixed(2)}`;
  }
  const endBot = botRev[botRev.length - 1];
  snowPath += ` L ${endBot[0].toFixed(2)} ${endBot[1].toFixed(2)} Z`;

  const crestLine = buildSmooth(topPts);
  const seamLine = buildSmooth(botPts);

  return (
    <span ref={wrapRef} aria-hidden className="pointer-events-none absolute -inset-[1px] overflow-visible">
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="block h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#bfc8d4" />
            <stop offset="52%" stopColor="#a3b0bf" />
            <stop offset="100%" stopColor={variant === "light" ? "#8c99a9" : "#828fa0"} />
          </linearGradient>
          <linearGradient id={hiId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(205,214,226,0)" />
            <stop offset="14%" stopColor="rgba(205,214,226,0.42)" />
            <stop offset="86%" stopColor="rgba(205,214,226,0.42)" />
            <stop offset="100%" stopColor="rgba(205,214,226,0)" />
          </linearGradient>
        </defs>

        <path
          d={seamLine}
          fill="none"
          stroke={variant === "light" ? "rgba(32,40,52,0.16)" : "rgba(0,0,0,0.42)"}
          strokeWidth={variant === "light" ? 0.9 : 1.1}
          strokeLinecap="round"
        />
        <path d={snowPath} fill={`url(#${gradId})`} />
        <path d={crestLine} fill="none" stroke={`url(#${hiId})`} strokeWidth="0.75" strokeLinecap="round" />
      </svg>
    </span>
  );
}
