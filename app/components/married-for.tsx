"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { WEDDING_MOMENT } from "../../lib/wedding-time";
import { CountdownUnit } from "./countdown";

function getTimeSince(now: number) {
  const totalSeconds = Math.max(0, Math.floor((now - WEDDING_MOMENT) / 1000));

  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60
  };
}

/**
 * The invitation's countdown run the other way: how long since the muhurtham.
 * It reuses the countdown's own markup and classes so it inherits the same
 * clock styling and the same landing placement.
 */
export function MarriedFor({ active = true }: { active?: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    if (!active) return;

    const interval = window.setInterval(update, 1_000);
    return () => window.clearInterval(interval);
  }, [active]);

  const since = now !== null && now >= WEDDING_MOMENT ? getTimeSince(now) : null;

  return (
    <section
      aria-label="How long Rithwik and Kalyani have been married"
      className="countdown countdown-journey"
    >
      <p className="countdown-kicker">HUSBAND AND WIFE FOR</p>
      <div className="countdown-clock">
        <CountdownUnit label="Days" value={since?.days ?? null} reducedMotion={reducedMotion} />
        <span className="countdown-separator" aria-hidden="true">❖</span>
        <CountdownUnit label="Hours" value={since?.hours ?? null} reducedMotion={reducedMotion} />
        <span className="countdown-separator" aria-hidden="true">❖</span>
        <CountdownUnit label="Minutes" value={since?.minutes ?? null} reducedMotion={reducedMotion} />
        <span className="countdown-separator" aria-hidden="true">❖</span>
        <CountdownUnit label="Seconds" value={since?.seconds ?? null} reducedMotion={reducedMotion} />
      </div>
      <p className="countdown-date">Since 10:30 PM <span>·</span> 29 October 2026</p>
    </section>
  );
}
