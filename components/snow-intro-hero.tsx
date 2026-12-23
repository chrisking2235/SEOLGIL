"use client";

import { useEffect, useRef, useState } from "react";
import { useViewNav } from "./view-context";
import { SnowCap } from "./snow-cap";

/* ─────────────────────────────────────────────────────────────
   SEOLGIL — 인트로 히어로
   검은 화면(강한 블러) → 전등 깜빡임 → 카메라가 뒤로 빠지며 작고 먼 가로등이
   오른쪽에 자리 잡음(은은한 약한 블러) → 함박눈
   · 캔버스 1장 + 수학 카메라 + 미리 그린 스프라이트(실시간 blur/shadow 없음)
   · 블러는 CSS opacity 전환으로 처리해 GPU 부하 최소화
   ───────────────────────────────────────────────────────────── */

const T_BLACK = 500;
const T_FLICKER = 1500;
const T_HOLD = 140;
const T_PULL = 2500;
const T_PULL_START = T_BLACK + T_FLICKER + T_HOLD;
const T_END = T_PULL_START + T_PULL;
const T_REVEAL = T_END - 800;

const FLICKER: [number, number][] = [
  [0, 0],
  [0.057, 0.85],
  [0.096, 0.04],
  [0.227, 0],
  [0.266, 0.6],
  [0.295, 0.1],
  [0.34, 0.95],
  [0.391, 0.3],
  [0.453, 0.04],
  [0.589, 0],
  [0.635, 0.9],
  [0.68, 0.5],
  [0.748, 1],
  [1, 1],
];

// 가로등 도면 좌표 (지면 y=560, 기둥 x=150)
const BULB = { x: 65, y: 36 };

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const easeInOutCubic = (t: number) =>
  t < 0.5 ? 7 * Math.pow(t, 3.8) : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutBack = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function sampleFlicker(p: number) {
  if (p <= 0) return 0;
  if (p >= 1) return 1;
  for (let i = 1; i < FLICKER.length; i++) {
    const [p1, v1] = FLICKER[i];
    if (p <= p1) {
      const [p0, v0] = FLICKER[i - 1];
      return v0 + (v1 - v0) * ((p - p0) / (p1 - p0));
    }
  }
  return 1;
}

function makeSprite(size: number, stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  for (const [o, col] of stops) grad.addColorStop(o, col);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** 삼각형 경계가 없는 부드러운 원뿔형 가로등 빛 스프라이트 */
function makeConeSprite(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const img = g.createImageData(w, h);
  const data = img.data;
  const cx = w * 0.5;

  for (let y = 0; y < h; y++) {
    const ny = y / (h - 1);
    // 위에서 아래로 퍼지는 폭 + 수직 감쇠
    const halfSpread = lerp(0.055, 0.46, Math.pow(ny, 0.88)) * w;
    const vFade = Math.pow(1 - ny, 1.35) * smoothstep(0, 0.04, ny);

    for (let x = 0; x < w; x++) {
      const dist = Math.abs(x - cx) / halfSpread;
      if (dist >= 1) continue;
      // 가우시안 형태의 부드러운 가장자리
      const hFade = Math.exp(-dist * dist * 2.8) * (1 - dist * dist);
      const alpha = Math.min(1, vFade * hFade * 0.24);
      const idx = (y * w + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 224;
      data[idx + 2] = 168;
      data[idx + 3] = Math.round(alpha * 255);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

type Flake = {
  x: number;
  y: number;
  z: number;
  s: number;
  vy: number;
  vx: number;
  sa: number;
  sf: number;
  ph: number;
  a: number;
};

type Layout = {
  mobile: boolean;
  groundY: number;
  u: number;
  baseX: number;
  bulbX: number;
  bulbY: number;
};

function computeLayout(W: number, H: number): Layout {
  const mobile = W < 768;
  // 가로등 5% 확대 및 아래로 소폭 하향 배치
  const groundY = H * (mobile ? 0.58 : 0.81);
  const lampH = Math.min(H * (mobile ? 0.357 : 0.504), W * (mobile ? 0.777 : 0.609));
  const u = lampH / 520;
  const bulbX = W * (mobile ? 0.61 : 0.69);
  const baseX = bulbX + (150 - BULB.x) * u;
  const bulbY = groundY - (560 - BULB.y) * u;
  return { mobile, groundY, u, baseX, bulbX, bulbY };
}

export function SnowIntroHero() {
  const { activeView, openView } = useViewNav();
  const isPurchase = activeView === "purchase";
  const isHome = activeView === "home";
  const purchaseModeRef = useRef(isPurchase);
  const fastForwardRef = useRef<(() => void) | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<"intro" | "clearing" | "done">("intro");
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    purchaseModeRef.current = isPurchase;
    if (isPurchase) {
      fastForwardRef.current?.();
    }
  }, [isPurchase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ── 스프라이트 (한 번만 생성)
    const flakeSprite = makeSprite(32, [
      [0, "rgba(255,255,255,1)"],
      [0.28, "rgba(240,244,250,0.55)"],
      [1, "rgba(240,244,250,0)"],
    ]);
    const warmSprite = makeSprite(32, [
      [0, "rgba(255,246,225,1)"],
      [0.28, "rgba(255,224,170,0.55)"],
      [1, "rgba(255,214,150,0)"],
    ]);
    const bokehSprite = makeSprite(64, [
      [0, "rgba(255,248,235,0.55)"],
      [0.55, "rgba(255,240,220,0.28)"],
      [0.8, "rgba(255,236,210,0.08)"],
      [1, "rgba(255,236,210,0)"],
    ]);
    const glowSprite = makeSprite(256, [
      [0, "rgba(255,240,210,1)"],
      [0.14, "rgba(255,218,162,0.58)"],
      [0.4, "rgba(255,192,120,0.17)"],
      [0.72, "rgba(255,180,110,0.04)"],
      [1, "rgba(255,180,110,0)"],
    ]);
    const coneSprite = makeConeSprite(192, 256);

    // ── 가로등 형상 (사진과 동일한 직선 경사 암 + 슬림한 헤드)
    const polePath = new Path2D("M150 470 L150 96 C150 74 145 65 129 58 L95 44");
    const headPath = new Path2D(
      "M2 -4.8 L-43 -7.4 C-48.5 -7.7 -52 -5.2 -52 -1.2 L-52 2.4 C-52 5.2 -48.5 6.4 -43 6.2 L2 5.4 C4.5 5.3 5.5 3.6 5.5 0.3 C5.5 -3.0 4.2 -4.7 2 -4.8 Z",
    );

    let W = 0;
    let H = 0;
    let dpr = 1;
    let L: Layout = computeLayout(1, 1);
    let zoomStart = 5;
    let bgGrad: CanvasGradient | null = null;
    let groundGrad: CanvasGradient | null = null;
    let poolGrad: CanvasGradient | null = null;
    let poolR = 1;
    let flakes: Flake[] = [];
    let boosts = new Float32Array(0);
    let bokeh: Flake[] = [];

    const newFlake = (randomY: boolean): Flake => {
      const z = Math.pow(Math.random(), 1.7);
      const scale = W < 768 ? 0.9 : 1;
      return {
        x: Math.random() * (W + 60) - 30,
        y: randomY ? Math.random() * H : -10 - Math.random() * 60,
        z,
        s: (0.42 + z * 1.25) * scale,
        vy: 18 + z * 58 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 6,
        sa: 4 + z * 16,
        sf: 0.35 + Math.random() * 0.9,
        ph: Math.random() * Math.PI * 2,
        a: 0.35 + z * 0.6,
      };
    };

    const newBokeh = (randomY: boolean): Flake => ({
      x: Math.random() * W,
      y: randomY ? Math.random() * H : -40 - Math.random() * 80,
      z: 1,
      s: 7 + Math.random() * 12,
      vy: 9 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 4,
      sa: 8 + Math.random() * 10,
      sf: 0.2 + Math.random() * 0.4,
      ph: Math.random() * Math.PI * 2,
      a: 0.04 + Math.random() * 0.08,
    });

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const nW = Math.max(1, rect.width);
      const nH = Math.max(1, rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, nW < 768 ? 1.5 : 1.75);
      canvas.width = Math.round(nW * dpr);
      canvas.height = Math.round(nH * dpr);

      if (W > 0) {
        const sx = nW / W;
        const sy = nH / H;
        for (const f of flakes) {
          f.x *= sx;
          f.y *= sy;
        }
        for (const b of bokeh) {
          b.x *= sx;
          b.y *= sy;
        }
      }
      W = nW;
      H = nH;
      L = computeLayout(W, H);
      zoomStart = Math.min(8.5, Math.max(4.0, (0.3 * W) / (46 * L.u)));

      bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#050608");
      bgGrad.addColorStop(0.55, "#0a0c10");
      bgGrad.addColorStop(1, "#0d0f13");

      // 눈 덮인 지면
      groundGrad = ctx.createLinearGradient(0, L.groundY - 55 * L.u, 0, L.groundY + 170 * L.u);
      groundGrad.addColorStop(0, "rgba(24,26,31,0)");
      groundGrad.addColorStop(0.28, "rgba(32,34,40,1)");
      groundGrad.addColorStop(1, "rgba(15,16,20,1)");

      // 바닥 빛 웅덩이
      poolR = 260 * L.u;
      poolGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, poolR);
      poolGrad.addColorStop(0, "rgba(255,226,174,0.44)");
      poolGrad.addColorStop(0.35, "rgba(255,214,150,0.16)");
      poolGrad.addColorStop(1, "rgba(255,206,140,0)");

      const target = Math.round(
        Math.min(1000, Math.max(220, (W * H) / 1100)) * (reduce ? 0.5 : 1),
      );
      if (flakes.length < target) {
        for (let i = flakes.length; i < target; i++) flakes.push(newFlake(true));
      } else if (flakes.length > target) {
        flakes.length = target;
      }
      boosts = new Float32Array(flakes.length);

      const bTarget = Math.round(Math.min(18, Math.max(8, W / 80)));
      if (bokeh.length < bTarget) {
        for (let i = bokeh.length; i < bTarget; i++) bokeh.push(newBokeh(true));
      } else bokeh.length = bTarget;
    };

    resize();

    html.setAttribute("data-intro", "playing");

    let tl = reduce ? T_END : 0;
    let buyT = purchaseModeRef.current ? 1 : 0;
    let buildT = purchaseModeRef.current ? 1 : 0;
    let rate = 1;
    let time = 0;
    let last = performance.now();
    let raf = 0;
    let running = false;
    let visible = true;
    let clearingDone = reduce;
    let revealedDone = reduce;

    if (reduce) {
      setPhase("done");
      setRevealed(true);
      html.removeAttribute("data-intro");
    }

    const finishIntro = () => {
      if (revealedDone) return;
      revealedDone = true;
      setPhase("done");
      setRevealed(true);
      html.removeAttribute("data-intro");
      removeSkip();
    };

    fastForwardRef.current = () => {
      if (tl < T_END) tl = T_END;
      clearingDone = true;
      finishIntro();
    };

    const onSkip = () => {
      if (tl < T_END) rate = 6;
    };
    const skipEvents: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "wheel", "touchstart"];
    const removeSkip = () => {
      for (const ev of skipEvents) window.removeEventListener(ev, onSkip);
    };
    if (!reduce) {
      for (const ev of skipEvents) window.addEventListener(ev, onSkip, { passive: true });
    }

    const ellipse = (x: number, y: number, rx: number, ry: number) => {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawSprite = (img: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
      if (a <= 0.003) return;
      ctx.globalAlpha = a > 1 ? 1 : a;
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    };

    const frame = (now: number) => {
      raf = 0;
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tl += dt * 1000 * rate;
      time += dt;

      const on =
        tl < T_BLACK
          ? 0
          : tl < T_BLACK + T_FLICKER
            ? sampleFlicker((tl - T_BLACK) / T_FLICKER)
            : 1 - 0.02 * (0.5 + 0.5 * Math.sin(time * 2.1) * Math.sin(time * 0.73 + 1.7));
      const pRaw = clamp01((tl - T_PULL_START) / T_PULL);
      const p = easeInOutCubic(pRaw);
      const targetBuy = purchaseModeRef.current ? 1 : 0;
      if (buyT < targetBuy) buyT = Math.min(1, buyT + dt / (reduce ? 0.01 : 2.35));
      else if (buyT > targetBuy) buyT = Math.max(0, buyT - dt / (reduce ? 0.01 : 2.6));
      if (buildT < targetBuy) buildT = Math.min(1, buildT + dt / (reduce ? 0.01 : 4.9));
      else if (buildT > targetBuy) buildT = Math.max(0, buildT - dt / (reduce ? 0.01 : 4.0));
      const b = easeInOutCubic(buyT);

      const zIntro = Math.pow(zoomStart, 1 - p);
      const zBuy = L.mobile ? 3.85 : 5.15;
      const z = lerp(zIntro, zBuy, b);

      // 대각선 왼쪽 아래 방향으로 더 가깝게 줌인 (눈사람 중심)
      const fx = lerp(L.bulbX, L.baseX - 42 * L.u, b);
      const fy = lerp(L.bulbY, L.groundY - 12 * L.u, b);
      const sx = lerp(lerp(W * 0.5, L.bulbX, p), L.mobile ? W * 0.48 : W * 0.67, b);
      const sy = lerp(lerp(H * 0.46, L.bulbY, p), L.mobile ? H * 0.35 : H * 0.71, b);

      const bgFade = smoothstep(0.12, 0.9, p);
      const snowI = tl < T_BLACK ? 0 : smoothstep(T_BLACK, T_BLACK + 600, tl);
      const snowZoom = Math.pow(zIntro, 0.45) * lerp(1, 1.24, b);
      const speedMul = (0.42 + 0.58 * smoothstep(0.25, 1, pRaw)) * (reduce ? 0.5 : 1);

      if (!clearingDone && tl >= T_PULL_START) {
        clearingDone = true;
        setPhase("clearing");
      }

      // ── 배경
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (bgFade > 0 && bgGrad) {
        ctx.globalAlpha = bgFade;
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);
      }

      // ── 눈 상태 업데이트 + 가로등 뒤쪽 눈 (f.z < 0.55) 먼저 그리기
      const u = L.u;
      const n = flakes.length;
      const activeF = n * snowI;
      const nActive = Math.min(n, Math.ceil(activeF));
      const wind = 9 * Math.sin(time * 0.11) + 5 * Math.sin(time * 0.37 + 1.2);
      const R = 190 * u * z;
      const bulbScreenX = sx + (L.bulbX - fx) * z;
      const bulbScreenY = sy + (L.bulbY - fy) * z;
      const lx = bulbScreenX + 8 * u * z;
      const ly = bulbScreenY + R * 0.55;
      const iRx2 = 1 / ((R * 0.9) * (R * 0.9));
      const iRy2 = 1 / ((R * 1.3) * (R * 1.3));
      const baseVis = 0.14 + 0.4 * bgFade;
      const k = dt * speedMul;

      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < nActive; i++) {
        const f = flakes[i];
        f.y += f.vy * k;
        f.x += (f.vx + wind * (0.3 + f.z)) * k + Math.cos(time * f.sf + f.ph) * f.sa * f.sf * k;
        if (f.y > H + 12) {
          f.y = -10 - Math.random() * 50;
          f.x = Math.random() * (W + 60) - 30;
        }
        if (f.x > W + 30) f.x -= W + 60;
        else if (f.x < -30) f.x += W + 60;

        const fade = clamp01(activeF - i);
        const dx = f.x - lx;
        const dy = f.y - ly;
        boosts[i] = on * fade * Math.exp(-(dx * dx * iRx2 + dy * dy * iRy2));

        if (f.z < 0.55) {
          const a = f.a * fade * baseVis;
          if (a > 0.015) {
            const sr = f.s * snowZoom;
            ctx.globalAlpha = a;
            ctx.drawImage(flakeSprite, f.x - sr, f.y - sr, sr * 2, sr * 2);
          }
        }
      }

      // ── 카메라 (월드 → 화면)
      const tx = sx - fx * z;
      const ty = sy - fy * z;
      ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * tx, dpr * ty);

      // 지면
      if (bgFade > 0 && groundGrad) {
        ctx.globalAlpha = bgFade;
        ctx.fillStyle = groundGrad;
        ctx.fillRect(-W * 2, L.groundY - 55 * u, W * 5, H * 3);
      }

      // 바닥 그림자 (기둥 오른쪽으로 길게)
      if (bgFade > 0.1 && on > 0.05) {
        ctx.globalAlpha = bgFade * on * 0.48;
        ctx.fillStyle = "#040507";
        ctx.beginPath();
        ctx.ellipse(L.baseX + 54 * u, L.groundY + 1 * u, 62 * u, 4.2 * u, 0.04, 0, Math.PI * 2);
        ctx.fill();
      }

      // 빛 웅덩이 + 부드러운 빛 원뿔 (가산 합성)
      ctx.globalCompositeOperation = "lighter";
      if (poolGrad && on > 0.01) {
        ctx.globalAlpha = on * (0.28 + 0.72 * bgFade);
        ctx.save();
        ctx.translate(L.bulbX + 10 * u, L.groundY + 3 * u);
        ctx.scale(1, 0.21);
        ctx.fillStyle = poolGrad;
        ctx.fillRect(-poolR, -poolR, poolR * 2, poolR * 2);
        ctx.restore();
      }
      if (on > 0.01) {
        ctx.globalAlpha = on * (0.55 + 0.45 * bgFade);
        const coneW = 430 * u;
        const coneH = (560 - BULB.y + 18) * u;
        ctx.drawImage(coneSprite, L.bulbX - coneW * 0.5, L.bulbY - 4 * u, coneW, coneH);
      }
      ctx.globalCompositeOperation = "source-over";

      // ── 가로등 (사실적 금속 음영 + 눈 덮인 받침)
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.translate(L.baseX, L.groundY);
      ctx.scale(u, u);
      ctx.translate(-150, -560);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      // 기둥 그림자측 / 기본 금속 몸체
      ctx.strokeStyle = "#1c1e22";
      ctx.lineWidth = 6.2;
      ctx.stroke(polePath);
      ctx.strokeStyle = "#3c4047";
      ctx.lineWidth = 4.2;
      ctx.stroke(polePath);

      // 기둥 좌측 하이라이트 (전등 빛 방향 반사)
      ctx.save();
      ctx.translate(-1.3, 0);
      ctx.strokeStyle = on > 0.1 ? `rgba(255, 232, 195, ${0.14 + 0.34 * on})` : "rgba(170,176,184,0.28)";
      ctx.lineWidth = 1.25;
      ctx.stroke(polePath);
      ctx.restore();

      // 기둥 하단 칼라 + 검은 베이스
      ctx.fillStyle = "#7a7e85";
      ctx.fillRect(142, 463, 16, 8);
      ctx.fillStyle = "#0a0b0d";
      ctx.fillRect(140.5, 470, 19, 86);
      // 베이스 입체 하이라이트
      ctx.fillStyle = "rgba(180,185,194,0.26)";
      ctx.fillRect(141, 470, 1.5, 86);
      ctx.fillStyle = "rgba(255,235,205,0.12)";
      ctx.fillRect(143, 470, 1.2, 86);
      // 칼라 위 눈 + 바닥 눈 마운트
      ctx.fillStyle = "rgba(232,229,221,0.9)";
      ellipse(150, 463, 9.2, 2.4);
      ctx.fillStyle = "rgba(215,212,205,0.58)";
      ellipse(150, 558, 22, 4.2);

      // ── 구매 화면 전환 시 가로등 아래에서 몸통→얼굴→팔→목도리·단추·눈코 순서로 하나씩 조립되는 눈사람
      if (buildT > 0.05) {
        const smX = 106;
        const groundBaseY = 558.5;

        // 단계별 타이밍 (총 3.4초)
        const tFoot = smoothstep(0.08, 0.26, buildT); // 눈 바닥 · 발 자리
        const tBodyRoll = smoothstep(0.16, 0.44, buildT); // 몸통 눈덩이 굴러와 안착
        const tHeadDrop = smoothstep(0.42, 0.63, buildT); // 머리 눈덩이 위에서 내려와 안착
        const tArmL = smoothstep(0.6, 0.73, buildT); // 왼팔 꽂힘
        const tArmR = smoothstep(0.67, 0.8, buildT); // 오른팔 꽂힘
        const tScarf = smoothstep(0.75, 0.88, buildT); // 목도리 감김
        const tBtn1 = easeOutBack(smoothstep(0.81, 0.89, buildT)); // 단추 1
        const tBtn2 = easeOutBack(smoothstep(0.85, 0.93, buildT)); // 단추 2
        const tEyeL = easeOutBack(smoothstep(0.88, 0.95, buildT)); // 왼쪽 눈
        const tEyeR = easeOutBack(smoothstep(0.91, 0.97, buildT)); // 오른쪽 눈
        const tNose = smoothstep(0.93, 1.0, buildT); // 당근 코 꽂힘

        const bodyR = 13.8;
        const headR = 9.5;
        const bodyY = groundBaseY - bodyR * 0.84;
        const headFinalY = bodyY - bodyR * 0.82 - headR * 0.75;

        // 1. 눈 바닥 발받침 + 몸통 굴러온 눈자국
        if (tFoot > 0.01) {
          ctx.globalAlpha = tFoot * 0.4;
          ctx.fillStyle = "#040507";
          ellipse(smX + 11 * tFoot, groundBaseY + 1, 19 * tFoot, 3.2 * tFoot);

          ctx.globalAlpha = tFoot * 0.8;
          ctx.fillStyle = "rgba(218, 222, 228, 0.75)";
          ellipse(smX, groundBaseY, 17 * tFoot, 3.3 * tFoot);
        }

        // 2. 몸통: 왼쪽에서 작게 굴러오며 커지고 제자리에 멈춤
        if (tBodyRoll > 0.01) {
          const rollE = easeInOutCubic(tBodyRoll);
          const curX = lerp(smX - 38, smX, rollE);
          const curR = lerp(5.5, bodyR, rollE);
          const curY = groundBaseY - curR * 0.84;
          ctx.globalAlpha = smoothstep(0, 0.25, tBodyRoll);
          const g1 = ctx.createRadialGradient(
            curX - curR * 0.34,
            curY - curR * 0.34,
            curR * 0.1,
            curX,
            curY,
            curR,
          );
          g1.addColorStop(0, "#fff5e2");
          g1.addColorStop(0.45, "#d8dee8");
          g1.addColorStop(0.85, "#8792a3");
          g1.addColorStop(1, "#4f5766");
          ctx.fillStyle = g1;
          ellipse(curX, curY, curR * 1.03, curR * 0.97);
        }

        // 3. 얼굴(머리): 위쪽에서 내려와 살짝 눌러앉듯 붙음
        const curHeadY = lerp(headFinalY - 22, headFinalY, easeOutBack(tHeadDrop));
        if (tHeadDrop > 0.01) {
          const r2 = headR * lerp(0.7, 1, smoothstep(0, 0.5, tHeadDrop));
          ctx.globalAlpha = smoothstep(0, 0.3, tHeadDrop);
          const g2 = ctx.createRadialGradient(
            smX - r2 * 0.36,
            curHeadY - r2 * 0.36,
            r2 * 0.1,
            smX,
            curHeadY,
            r2,
          );
          g2.addColorStop(0, "#fff7e8");
          g2.addColorStop(0.45, "#dde3ec");
          g2.addColorStop(0.86, "#8c96a7");
          g2.addColorStop(1, "#535b6a");
          ctx.fillStyle = g2;
          ellipse(smX, curHeadY, r2, r2 * 0.96);
        }

        // 4. 나뭇가지 팔 (왼쪽 → 오른쪽 순서로 바깥에서 안쪽으로 꽂힘)
        ctx.strokeStyle = "#4b382c";
        ctx.lineWidth = 1.4;
        ctx.lineCap = "round";
        if (tArmL > 0.01) {
          const offL = lerp(14, 0, easeInOutCubic(tArmL));
          ctx.globalAlpha = smoothstep(0, 0.35, tArmL);
          ctx.beginPath();
          ctx.moveTo(smX - bodyR * 0.78 - offL, bodyY - bodyR * 0.22);
          ctx.lineTo(smX - bodyR * 0.78 - 10.5 - offL, bodyY - bodyR * 0.22 - 6.5);
          ctx.stroke();
        }
        if (tArmR > 0.01) {
          const offR = lerp(14, 0, easeInOutCubic(tArmR));
          ctx.globalAlpha = smoothstep(0, 0.35, tArmR);
          ctx.beginPath();
          ctx.moveTo(smX + bodyR * 0.78 + offR, bodyY - bodyR * 0.22);
          ctx.lineTo(smX + bodyR * 0.78 + 10.5 + offR, bodyY - bodyR * 0.22 - 5);
          ctx.stroke();
        }

        // 5. 목도리: 왼쪽에서 오른쪽으로 둘러지고 끝자락이 내려옴
        const neckY = headFinalY + headR * 0.74;
        if (tScarf > 0.01) {
          const wScarf = headR * 1.72 * easeInOutCubic(tScarf);
          ctx.globalAlpha = smoothstep(0, 0.25, tScarf);
          ctx.fillStyle = "#6e2932";
          ctx.beginPath();
          ctx.roundRect(smX - headR * 0.86, neckY - 2, wScarf, 4, 2);
          ctx.fill();

          const tailProg = smoothstep(0.45, 1, tScarf);
          if (tailProg > 0.01) {
            ctx.save();
            ctx.translate(smX + headR * 0.42, neckY + 1.4);
            ctx.rotate(-0.18);
            ctx.fillStyle = "#5a2028";
            ctx.beginPath();
            ctx.roundRect(-1.7, 0, 3.6, 8.8 * tailProg, 1.4);
            ctx.fill();
            ctx.restore();
          }
        }

        // 6. 단추 하나씩
        ctx.fillStyle = "#1d2026";
        if (tBtn1 > 0.01) {
          ctx.globalAlpha = Math.min(1, tBtn1);
          ellipse(smX - 0.8, bodyY - 3.2, 0.95 * tBtn1, 0.95 * tBtn1);
        }
        if (tBtn2 > 0.01) {
          ctx.globalAlpha = Math.min(1, tBtn2);
          ellipse(smX - 0.8, bodyY + 1.8, 0.95 * tBtn2, 0.95 * tBtn2);
        }

        // 7. 눈 하나씩 → 8. 당근 코
        ctx.fillStyle = "#181a1f";
        if (tEyeL > 0.01) {
          ctx.globalAlpha = Math.min(1, tEyeL);
          ellipse(smX - 3.3, curHeadY - 1.5, 0.95 * tEyeL, 1.05 * tEyeL);
        }
        if (tEyeR > 0.01) {
          ctx.globalAlpha = Math.min(1, tEyeR);
          ellipse(smX + 1.1, curHeadY - 1.4, 0.95 * tEyeR, 1.05 * tEyeR);
        }
        if (tNose > 0.01) {
          const nPush = easeInOutCubic(tNose);
          ctx.globalAlpha = smoothstep(0, 0.3, tNose);
          ctx.fillStyle = "#d97a38";
          ctx.beginPath();
          ctx.moveTo(smX - 1.0, curHeadY - 0.1);
          ctx.lineTo(smX - 1.0 - 5.2 * nPush, curHeadY + 0.9);
          ctx.lineTo(smX - 0.8, curHeadY + 1.5);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 헤드 본체 (사진과 동일한 23도 기울어진 슬림 일체형 하우징)
      ctx.save();
      ctx.translate(95, 44);
      ctx.rotate(0.4);

      // 헤드 몸체 (매트 다크 차콜)
      ctx.fillStyle = "#16181c";
      ctx.fill(headPath);
      ctx.strokeStyle = "rgba(120,126,136,0.34)";
      ctx.lineWidth = 0.75;
      ctx.stroke(headPath);

      // 상단 입체 리지(능선) 하이라이트
      ctx.beginPath();
      ctx.moveTo(2, -3.4);
      ctx.lineTo(-43, -5.8);
      ctx.strokeStyle = "rgba(175,182,192,0.35)";
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // 측면 음영 라인
      ctx.beginPath();
      ctx.moveTo(1, 0.4);
      ctx.lineTo(-46, -0.6);
      ctx.strokeStyle = "rgba(255,255,255,0.08)";
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // 하부 오목 LED 슬롯
      ctx.fillStyle = "#090a0c";
      ctx.beginPath();
      ctx.roundRect(-45, 3.3, 27, 2.8, 1.4);
      ctx.fill();

      // LED 발광부
      ctx.fillStyle = "#2b2924";
      ctx.beginPath();
      ctx.roundRect(-43.5, 3.8, 24, 1.9, 0.95);
      ctx.fill();
      if (on > 0.005) {
        ctx.globalAlpha = on;
        ctx.fillStyle = "#ffe8bc";
        ctx.beginPath();
        ctx.roundRect(-43.5, 3.8, 24, 1.9, 0.95);
        ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath();
        ctx.roundRect(-40, 4.1, 17, 1.3, 0.65);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();

      // 전등 주변의 은은한 대기 광륜만 남김 (동그란 코어 빛 제거)
      ctx.globalCompositeOperation = "lighter";
      const gy = L.bulbY + 1.5 * u;
      drawSprite(glowSprite, L.bulbX, gy + 10 * u, 210 * u, 0.16 * on);
      drawSprite(glowSprite, L.bulbX, gy, 52 * u, 0.12 * on);

      // ── 가로등 앞쪽 눈 (f.z >= 0.55, 화면 좌표)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      for (let i = 0; i < nActive; i++) {
        const f = flakes[i];
        if (f.z >= 0.55) {
          const fade = clamp01(activeF - i);
          const a = f.a * fade * baseVis;
          if (a > 0.015) {
            const sr = f.s * snowZoom;
            ctx.globalAlpha = a;
            ctx.drawImage(flakeSprite, f.x - sr, f.y - sr, sr * 2, sr * 2);
          }
        }
      }

      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < nActive; i++) {
        const b = boosts[i];
        if (b > 0.03) {
          const f = flakes[i];
          const s = f.s * snowZoom * (1 + 0.25 * b);
          ctx.globalAlpha = Math.min(1, b * f.a * 1.15);
          ctx.drawImage(warmSprite, f.x - s, f.y - s, s * 2, s * 2);
        }
      }

      if (bgFade > 0.01 && snowI > 0.01) {
        for (const b of bokeh) {
          b.y += b.vy * k;
          b.x += (b.vx + wind * 1.4) * k + Math.cos(time * b.sf + b.ph) * b.sa * b.sf * k;
          if (b.y > H + 60) {
            const nb = newBokeh(false);
            Object.assign(b, nb);
          }
          if (b.x > W + 60) b.x -= W + 120;
          else if (b.x < -60) b.x += W + 120;
          const dx = b.x - lx;
          const dy = b.y - ly;
          const lit = on * Math.exp(-(dx * dx * iRx2 + dy * dy * iRy2));
          drawSprite(bokehSprite, b.x, b.y, b.s * snowZoom, b.a * bgFade * snowI * (0.6 + 1.2 * lit));
        }
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      if (!revealedDone && tl >= T_REVEAL) finishIntro();

      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const sync = () => {
      if (visible && !document.hidden) start();
      else stop();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0 },
    );
    io.observe(section);
    document.addEventListener("visibilitychange", sync);

    let resizeT = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(resizeT);
      resizeT = window.setTimeout(resize, 80);
    });
    ro.observe(section);

    sync();

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      window.clearTimeout(resizeT);
      document.removeEventListener("visibilitychange", sync);
      removeSkip();
      html.removeAttribute("data-intro");
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative h-[100dvh] min-h-[520px] w-full overflow-hidden bg-black"
    >
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`hero-canvas-blur absolute inset-0 block h-full w-full ${phase !== "intro" ? "is-clearing" : ""} ${isPurchase ? "is-purchase" : ""}`}
      />

      <div aria-hidden className="hero-vignette pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className={`hero-bottom-shade pointer-events-none absolute inset-x-0 bottom-0 h-[46%] ${revealed ? "is-revealed" : ""}`}
      />

      <div
        aria-hidden={!isHome}
        inert={!isHome ? true : undefined}
        className={`hero-copy absolute inset-x-0 bottom-0 transition-opacity duration-[950ms] md:inset-y-0 md:flex md:items-center ${
          revealed && isHome ? "is-revealed opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <div className="mx-auto w-full max-w-6xl px-[clamp(22px,6vw,48px)] pb-[clamp(48px,10svh,124px)] md:pb-0">
          <div className="max-w-[30rem]">
            <p
              className="hero-line ml-[clamp(3px,0.5vw,6px)] text-[clamp(9px,2.34vw,10.35px)] font-medium uppercase tracking-[0.32em] text-[#bdb4a5]"
              style={{ "--d": "0ms" } as React.CSSProperties}
            >
              Seolgil · Handmade Edition
            </p>
            <h1
              className="hero-line mt-[clamp(12px,2.2vw,20px)] break-keep text-[clamp(1.575rem,5.76vw,2.835rem)] font-light leading-[1.24] tracking-[-0.02em] text-[#f3eee5]"
              style={{ "--d": "184ms" } as React.CSSProperties}
            >
              가로등 아래서만
              <br />
              유독 환하게 내리던 눈.
            </h1>
            <p
              className="hero-line mt-[clamp(15.2px,2.78vw,25.3px)] ml-[clamp(3px,0.5vw,6px)] max-w-[34rem] break-keep text-[clamp(0.646rem,2vw,0.731rem)] font-light leading-[1.85] text-[#a9a398] sm:whitespace-nowrap"
              style={{ "--d": "368ms" } as React.CSSProperties}
            >
              함께 웃으며 지나쳤던 눈 내리던 그 밤이, 당신 곁에서 오래 머물기를.
            </p>
            <div
              className="hero-line mt-[clamp(27.8px,5.06vw,45.5px)] flex flex-wrap items-center gap-3.5"
              style={{ "--d": "552ms" } as React.CSSProperties}
            >
              <button
                type="button"
                onClick={() => openView("piece")}
                className="relative inline-flex cursor-pointer items-center rounded-full border border-[#a3b0bf]/25 bg-white/[0.02] px-[clamp(22px,5vw,28px)] py-[clamp(11px,2.6vw,13px)] text-[clamp(11px,2.8vw,12px)] font-medium tracking-[0.08em] text-[#e9e3d8] shadow-[0_0_16px_0px_rgba(245,224,190,0.028)] transition-[background-color,border-color,box-shadow,transform] duration-500 hover:border-[#bfc8d4]/40 hover:bg-white/[0.06] hover:shadow-[0_0_20px_0px_rgba(245,224,190,0.055)] active:scale-[0.98]"
              >
                <SnowCap variant="dark" seed={0.8} />
                <span>스노우볼 보기</span>
              </button>
              <button
                type="button"
                onClick={() => openView("purchase")}
                className="relative inline-flex cursor-pointer items-center rounded-full border border-[#a3b0bf]/25 bg-white/[0.02] px-[clamp(22px,5vw,28px)] py-[clamp(11px,2.6vw,13px)] text-[clamp(11px,2.8vw,12px)] font-medium tracking-[0.08em] text-[#e9e3d8] shadow-[0_0_16px_0px_rgba(245,224,190,0.028)] transition-[background-color,border-color,box-shadow,transform] duration-500 hover:border-[#bfc8d4]/40 hover:bg-white/[0.06] hover:shadow-[0_0_20px_0px_rgba(245,224,190,0.055)] active:scale-[0.98]"
              >
                <SnowCap variant="dark" seed={2.4} />
                <span>구매하기</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
