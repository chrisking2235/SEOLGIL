export function SiteFooter() {
  return (
    <footer id="contact" className="border-t border-white/[0.06] bg-[var(--background)]">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-[clamp(22px,6vw,48px)] py-10 text-xs text-[#7d786f] sm:flex-row sm:items-center sm:justify-between">
        <span className="font-medium uppercase tracking-[0.28em] text-[#d8d1c5]">SEOLGIL</span>
        <p>© {new Date().getFullYear()} SEOLGIL. All rights reserved.</p>
      </div>
    </footer>
  );
}
