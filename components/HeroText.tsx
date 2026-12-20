"use client";

import { useEffect, useRef, useState } from "react";
import { getSiteContent } from "@/lib/data";

interface HeroContent {
  headlineA: string;
  headlineB: string;
  subtext: string;
  primaryCta: string;
  secondaryCta: string;
}

const DEFAULTS: HeroContent = {
  headlineA: "Your Italian Dream.",
  headlineB: "A Clearer Plan.",
  subtext:
    "Discover suitable Italian universities, explore scholarship opportunities and plan your next steps with personalised study guidance.",
  primaryCta: "Check My Eligibility",
  secondaryCta: "Explore Universities",
};

const DEADLINES = [
  { uni: "Ca' Foscari, Venice", date: "14 Jan 2027", label: "Round 1 deadline" },
  { uni: "IUAV, Venice", date: "18 Feb 2027", label: "Application deadline" },
];

/** Split headline into letter spans so nearby letters can glow gold. */
function Letters({ text }: { text: string }) {
  return (
    <>
      {text.split("").map((ch, i) => (
        <span key={i} className="hero-letter" aria-hidden="true">
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </>
  );
}

/**
 * Hero copy — editable in Admin → Website Content; built-in copy is the fallback.
 * Mouse motion (hero only): cursor glow trail, spotlight follow, parallax
 * layers, letters turn gold near the cursor, blur-to-sharp headline and
 * floating deadline cards. Disabled for prefers-reduced-motion.
 */
export default function HeroText() {
  const [c, setC] = useState<HeroContent>(DEFAULTS);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getSiteContent<Partial<HeroContent>>("home_hero").then((v) => {
      if (v) setC({ ...DEFAULTS, ...v });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const section = root.closest("section") ?? root;

    // Spotlight + cursor glow ring, scoped to the hero section only.
    const spot = document.createElement("div");
    spot.className = "hero-spotlight";
    spot.setAttribute("aria-hidden", "true");
    const ring = document.createElement("div");
    ring.className = "hero-cursor-ring";
    ring.setAttribute("aria-hidden", "true");
    section.appendChild(spot);
    section.appendChild(ring);

    const layers = Array.from(root.querySelectorAll<HTMLElement>("[data-depth]"));
    const letters = Array.from(root.querySelectorAll<HTMLElement>(".hero-letter"));
    let raf = 0;
    let tx = -999, ty = -999, rx = -999, ry = -999;
    let lastTrail = 0;
    let letterRects: { el: HTMLElement; x: number; y: number }[] = [];

    const cacheLetters = () => {
      const sr = section.getBoundingClientRect();
      letterRects = letters.map((el) => {
        const r = el.getBoundingClientRect();
        return { el, x: r.left - sr.left + r.width / 2, y: r.top - sr.top + r.height / 2 };
      });
    };
    cacheLetters();
    window.addEventListener("resize", cacheLetters);

    const tick = () => {
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      spot.style.background = `radial-gradient(520px circle at ${tx}px ${ty}px, rgba(199,160,90,0.20), rgba(199,160,90,0.06) 42%, transparent 68%)`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      const sr = section.getBoundingClientRect();
      tx = e.clientX - sr.left;
      ty = e.clientY - sr.top;
      if (rx < -100) { rx = tx; ry = ty; }
      spot.style.opacity = "1";
      ring.style.opacity = "1";

      // Parallax layers (cards use negative depth = drift opposite).
      const nx = tx / sr.width - 0.5;
      const ny = ty / sr.height - 0.5;
      for (const layer of layers) {
        const d = parseFloat(layer.dataset.depth || "0");
        layer.style.transform = `translate3d(${(-nx * d).toFixed(1)}px, ${(-ny * d).toFixed(1)}px, 0)`;
      }

      // Letters near cursor lift and turn gold.
      for (const { el, x, y } of letterRects) {
        const dist = Math.hypot(tx - x, ty - y);
        if (dist < 110) {
          const k = 1 - dist / 110;
          el.style.color = "#e7c87a";
          el.style.transform = `translateY(${(-7 * k).toFixed(1)}px) scale(${(1 + 0.10 * k).toFixed(3)})`;
          el.style.textShadow = `0 0 ${(18 * k).toFixed(0)}px rgba(231,200,122,0.85)`;
        } else if (el.style.color) {
          el.style.color = "";
          el.style.transform = "";
          el.style.textShadow = "";
        }
      }

      // Gold sparkle trail (throttled).
      const now = performance.now();
      if (now - lastTrail > 45) {
        lastTrail = now;
        const dot = document.createElement("span");
        dot.className = "hero-trail-dot";
        dot.style.left = `${tx}px`;
        dot.style.top = `${ty}px`;
        section.appendChild(dot);
        window.setTimeout(() => dot.remove(), 750);
      }
    };

    const onLeave = () => {
      spot.style.opacity = "0";
      ring.style.opacity = "0";
      for (const layer of layers) layer.style.transform = "";
      for (const { el } of letterRects) {
        el.style.color = "";
        el.style.transform = "";
        el.style.textShadow = "";
      }
    };

    section.addEventListener("pointermove", onMove as EventListener);
    section.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", cacheLetters);
      section.removeEventListener("pointermove", onMove as EventListener);
      section.removeEventListener("pointerleave", onLeave);
      spot.remove();
      ring.remove();
      section.querySelectorAll(".hero-trail-dot").forEach((d) => d.remove());
    };
  }, [c.headlineA, c.headlineB]);

  return (
    <div ref={rootRef} className="min-w-0 pt-2 lg:pt-8">
      <p data-depth="6" className="kicker !text-[#e7d3a1] transition-transform duration-300 ease-out will-change-transform">Study · Plan · Grow in Italy</p>
      <h1
        data-depth="12"
        aria-label={`${c.headlineA} ${c.headlineB}`}
        className="hero-blur-in font-display mt-4 text-[clamp(2.05rem,10vw,2.7rem)] leading-[1.08] font-black text-[#faf9f5] [text-shadow:0_2px_18px_rgba(8,38,31,0.55)] transition-transform duration-300 ease-out will-change-transform sm:text-6xl lg:text-[4.2rem]"
      >
        <Letters text={c.headlineA} />
        <span className="block text-[#e7d3a1]">
          <Letters text={c.headlineB} />
        </span>
      </h1>
      <p data-depth="8" className="mt-5 max-w-xl text-lg leading-relaxed text-[#faf9f5]/90 transition-transform duration-300 ease-out will-change-transform">{c.subtext}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <a href="/eligibility/" className="btn-gold">
          {c.primaryCta} <span aria-hidden="true">→</span>
        </a>
        <a href="/universities/" className="btn-ghost !border-[#faf9f5]/60 !text-[#faf9f5] hover:!bg-white/10">
          {c.secondaryCta}
        </a>
      </div>

      {/* Floating deadline cards */}
      <div data-depth="-16" className="mt-7 flex flex-wrap gap-3 transition-transform duration-300 ease-out will-change-transform">
        {DEADLINES.map((d, i) => (
          <a
            key={d.uni}
            href="/admissions/"
            className="hero-deadline-card group rounded-2xl border border-[#e7d3a1]/35 bg-[#08261f]/55 px-4 py-3 backdrop-blur-md"
            style={{ animationDelay: `${i * 1.4}s` }}
          >
            <span className="block text-[0.68rem] font-bold uppercase tracking-[0.14em] text-[#e7d3a1]">{d.label}</span>
            <span className="mt-0.5 block font-display text-base font-bold text-[#faf9f5]">{d.uni}</span>
            <span className="block text-sm font-semibold text-[#e7c87a]">{d.date} →</span>
          </a>
        ))}
      </div>

      <p className="mt-5 text-sm leading-relaxed text-[#faf9f5]/70">
        For Indian students &amp; parents · Intake focus 2027–28 · No guaranteed-admission claims — honest
        guidance only.
      </p>
    </div>
  );
}
