"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/**
 * Adsterra Native Banner (Shad's publisher account, added
 * 2026-12-16). Native/banner only — never popunder/social bar.
 * Loads only after the visitor accepts advertising cookies
 * (n92_cookie_consent_v1), so consent stays meaningful.
 */
const CONTAINER_ID = "container-43057e7bec2b2aaee69ef91722cfe6a4";
const SCRIPT_SRC = "https://bauval.org/21/43057e7bec2b2aaee69ef91722cfe6a4";

function advertisingAllowed(): boolean {
  try {
    const raw = window.localStorage.getItem("n92_cookie_consent_v1");
    if (!raw) return false;
    return !!(JSON.parse(raw) as { advertising?: boolean }).advertising;
  } catch {
    return false;
  }
}

const EXCLUDED = ["/admin", "/student", "/eligibility", "/contact", "/book-consultation"];

export default function AdsterraNative() {
  const pathname = usePathname() || "/";
  const [allowed, setAllowed] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    const check = () => setAllowed(advertisingAllowed());
    check();
    const timer = window.setInterval(check, 2000);
    const stop = window.setTimeout(() => window.clearInterval(timer), 60000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, []);

  useEffect(() => {
    if (!allowed || loaded.current) return;
    loaded.current = true;
    const script = document.createElement("script");
    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = SCRIPT_SRC;
    document.body.appendChild(script);
  }, [allowed]);

  if (!allowed || EXCLUDED.some((x) => pathname.startsWith(x))) return null;
  return (
    <div className="mx-auto mt-10 w-full max-w-5xl px-1" aria-label="Advertisement">
      <p className="mb-1 text-center text-[0.65rem] uppercase tracking-[0.18em] text-[#202824]/40">Advertisement</p>
      <div id={CONTAINER_ID} />
    </div>
  );
}
