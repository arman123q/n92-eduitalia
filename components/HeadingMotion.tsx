"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Heading polish only (no content/structure change):
 * every section heading (h1 / large h2 in <main>) gets blur-to-sharp
 * reveal on scroll (IntersectionObserver) and letters lift + turn gold
 * near the mouse. Words are wrapped nowrap so they never break mid-word.
 * Skips admin/student areas and the hero (it has its own motion).
 */
export default function HeadingMotion() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/student")) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const headings = Array.from(
      document.querySelectorAll<HTMLElement>("main h1, main h2")
    ).filter((h) => {
      if (h.querySelector(".hero-letter")) return false; // hero already done
      if (h.dataset.headingMotion) return false;
      // Section/page headings only — not small card titles.
      return h.tagName === "H1" || /text-(2xl|3xl|4xl|5xl)/.test(h.className);
    });

    const cleanups: (() => void)[] = [];

    for (const h of headings) {
      h.dataset.headingMotion = "1";
      if (!h.getAttribute("aria-label")) {
        h.setAttribute("aria-label", (h.textContent || "").trim().replace(/\s+/g, " "));
      }

      // Split text nodes into word (nowrap) > letter spans, preserving
      // any child elements (spans, links, icons) untouched.
      const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      const textNodes: Text[] = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode as Text);
      for (const node of textNodes) {
        const text = node.textContent || "";
        if (!text.trim()) continue;
        const frag = document.createDocumentFragment();
        text.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(" "));
            return;
          }
          const word = document.createElement("span");
          word.className = "hero-word";
          word.setAttribute("aria-hidden", "true");
          for (const ch of part) {
            const letter = document.createElement("span");
            letter.className = "hero-letter heading-letter";
            letter.textContent = ch;
            word.appendChild(letter);
          }
          frag.appendChild(word);
        });
        node.replaceWith(frag);
      }

      if (!reduced) {
        h.classList.add("heading-blur");
        const letters = Array.from(h.querySelectorAll<HTMLElement>(".heading-letter"));
        const onMove = (e: PointerEvent) => {
          for (const el of letters) {
            const r = el.getBoundingClientRect();
            const dist = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
            if (dist < 90) {
              const k = 1 - dist / 90;
              el.style.color = "#b8862e";
              el.style.transform = `translateY(${(-5 * k).toFixed(1)}px) scale(${(1 + 0.08 * k).toFixed(3)})`;
              el.style.textShadow = `0 0 ${(14 * k).toFixed(0)}px rgba(199,160,90,0.65)`;
            } else if (el.style.color) {
              el.style.color = "";
              el.style.transform = "";
              el.style.textShadow = "";
            }
          }
        };
        const onLeave = () => {
          for (const el of letters) {
            el.style.color = "";
            el.style.transform = "";
            el.style.textShadow = "";
          }
        };
        h.addEventListener("pointermove", onMove);
        h.addEventListener("pointerleave", onLeave);
        cleanups.push(() => {
          h.removeEventListener("pointermove", onMove);
          h.removeEventListener("pointerleave", onLeave);
        });
      }
    }

    let io: IntersectionObserver | null = null;
    if (!reduced && headings.length) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("heading-in");
              io?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.25, rootMargin: "0px 0px -8% 0px" }
      );
      headings.forEach((h) => io?.observe(h));
    }

    return () => {
      io?.disconnect();
      cleanups.forEach((fn) => fn());
    };
  }, [pathname]);

  return null;
}
