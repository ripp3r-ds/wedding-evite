"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { WeddingOpening } from "./components/wedding-opening";
import { MusicToggle, requestMusicStart } from "./components/music-toggle";
import { StoryChapterCard } from "./components/story-chapter";
import { StoryThanks } from "./components/story-thanks";
import { chapters, storyStops } from "../lib/story-chapters";
import {
  readSessionValue,
  removeSessionValue,
  writeSessionValue
} from "../lib/session-storage";

const PROGRESS_KEY = "wedding-story:progress";
const LAST_STOP_KEY = "wedding-story:last-stop";

// A portrait from the wedding, held faintly behind the welcome.
const WELCOME_BACKDROP = "/images/story/wedding/0u7a9104.webp";

// The page background shows briefly during the transition between chapters,
// so it follows each chapter's scene veil rather than flashing the landing's.
const hallColors = [
  "#2b0e12",
  "#3a0f26",
  "#3f2906",
  "#3f2906",
  "#45101b",
  "#0f2e2a",
  "#1a1740",
  "#2b0e12"
] as const;

function Story({ onReplay }: { onReplay: () => void }) {
  return (
    <main className="story">
      <div className="story-grain" aria-hidden="true" />
      {chapters.map((chapter) => (
        <StoryChapterCard chapter={chapter} key={chapter.id} />
      ))}
      <StoryThanks onReplay={onReplay} />
    </main>
  );
}

export default function Home() {
  const [announced, setAnnounced] = useState(false);
  const [openingReady, setOpeningReady] = useState(false);
  const [resumeRevealed, setResumeRevealed] = useState(false);
  const [stopIndex, setStopIndex] = useState(-1);
  const [scrolling, setScrolling] = useState(false);
  const [seenSectionEnds, setSeenSectionEnds] = useState<Set<string>>(
    () => new Set()
  );
  const [resumeStop, setResumeStop] = useState<string | null | undefined>(
    undefined
  );
  const [openingKey, setOpeningKey] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const unlockStory = useCallback(() => {
    setAnnounced(true);
    writeSessionValue(PROGRESS_KEY, "revealed");
  }, []);
  const markOpeningReady = useCallback(() => setOpeningReady(true), []);
  const startMusic = useCallback(() => requestMusicStart(), []);

  const nextStop = storyStops[stopIndex + 1];
  const hall = hallColors[stopIndex + 1] ?? hallColors[0];
  const currentStop = stopIndex >= 0 ? storyStops[stopIndex] : undefined;
  const cueReady =
    stopIndex < 0
      ? openingReady
      : currentStop !== undefined && seenSectionEnds.has(currentStop.id);
  const progressIndex = Math.min(
    storyStops.length - 1,
    Math.max(0, stopIndex + 1)
  );

  const scrollToStop = useCallback(
    (id: string, behavior?: ScrollBehavior) => {
      const scroller = scrollerRef.current;
      const target = document.getElementById(id);
      if (!scroller || !target) return;
      const top =
        target.getBoundingClientRect().top -
        scroller.getBoundingClientRect().top +
        scroller.scrollTop;
      scroller.scrollTo({
        top,
        behavior: behavior ?? (reducedMotion ? "auto" : "smooth")
      });
    },
    [reducedMotion]
  );

  useEffect(() => {
    const navigation = performance.getEntriesByType(
      "navigation"
    )[0] as PerformanceNavigationTiming | undefined;
    // An explicit reload starts again from the sealed welcome.
    if (navigation?.type === "reload") {
      removeSessionValue(PROGRESS_KEY);
      removeSessionValue(LAST_STOP_KEY);
      setResumeStop(null);
      return;
    }

    const revealed = readSessionValue(PROGRESS_KEY) === "revealed";
    const savedStop = readSessionValue(LAST_STOP_KEY);
    const validStop =
      savedStop === "opening" ||
      storyStops.some((stop) => stop.id === savedStop);

    if (revealed) {
      setResumeRevealed(true);
      setAnnounced(true);
      setResumeStop(validStop ? savedStop : "opening");
    } else {
      setResumeStop(null);
    }
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !announced) return;

    let settle = 0;
    const sectionIds = ["opening", ...storyStops.map((stop) => stop.id)];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((node): node is HTMLElement => node !== null);

    // Which section the guest is on is tracked by the browser rather than by
    // measuring on every scroll event, which forced layout several times a
    // frame while dragging on a phone.
    const ratios = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          ratios.set(entry.target.id, entry.intersectionRatio);
        }

        let bestId = sectionIds[0];
        let bestRatio = -1;
        for (const id of sectionIds) {
          const ratio = ratios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }

        const nextIndex = sectionIds.indexOf(bestId) - 1;
        setStopIndex((current) => (current === nextIndex ? current : nextIndex));
      },
      {
        root: scroller,
        threshold: [0, 0.25, 0.5, 0.75, 1]
      }
    );

    sections.forEach((section) => observer.observe(section));

    const endObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = (entry.target as HTMLElement).dataset.journeyEnd;
          if (!id) continue;
          setSeenSectionEnds((current) => {
            if (current.has(id)) return current;
            const next = new Set(current);
            next.add(id);
            return next;
          });
        }
      },
      {
        root: scroller,
        rootMargin: "0px 0px -72px 0px",
        threshold: 0.99
      }
    );
    document
      .querySelectorAll<HTMLElement>("[data-journey-end]")
      .forEach((marker) => endObserver.observe(marker));

    const onScroll = () => {
      setScrolling(true);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => setScrolling(false), 850);
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      endObserver.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      window.clearTimeout(settle);
    };
  }, [announced]);

  useEffect(() => {
    if (!announced || resumeStop === undefined) return;
    if (resumeStop === null || resumeStop === "opening") {
      setResumeStop(null);
      return;
    }

    let restored = 0;
    const frame = window.requestAnimationFrame(() => {
      scrollToStop(resumeStop, "auto");
      restored = window.setTimeout(() => setResumeStop(null), 350);
    });
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(restored);
    };
  }, [announced, resumeStop, scrollToStop]);

  useEffect(() => {
    if (!announced || resumeStop !== null) return;
    const stop = stopIndex >= 0 ? storyStops[stopIndex]?.id : "opening";
    if (stop) writeSessionValue(LAST_STOP_KEY, stop);
  }, [announced, resumeStop, stopIndex]);

  function showNextChapter() {
    const upcoming = storyStops[stopIndex + 1];
    if (!upcoming) return;
    setStopIndex((current) => current + 1);
    window.requestAnimationFrame(() => scrollToStop(upcoming.id));
  }

  function replayWelcome() {
    const scroller = scrollerRef.current;
    scroller?.scrollTo({ top: 0, behavior: "auto" });
    removeSessionValue(PROGRESS_KEY);
    removeSessionValue(LAST_STOP_KEY);
    setAnnounced(false);
    setOpeningReady(false);
    setResumeRevealed(false);
    setResumeStop(null);
    setStopIndex(-1);
    setScrolling(false);
    setSeenSectionEnds(new Set());
    setOpeningKey((current) => current + 1);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>(".wax-seal")?.focus();
      });
    });
  }

  return (
    <div className="invitation" style={{ backgroundColor: hall }}>
      <div
        aria-label="Our wedding story"
        className="invitation-scroller"
        data-locked={announced ? undefined : "true"}
        ref={scrollerRef}
        role="region"
        tabIndex={0}
      >
        <WeddingOpening
          backdropSrc={WELCOME_BACKDROP}
          key={openingKey}
          onAnnouncement={unlockStory}
          onInvitationOpen={startMusic}
          onJourneyReady={markOpeningReady}
          resumeRevealed={resumeRevealed}
          variant="story"
        />
        {announced ? <Story onReplay={replayWelcome} /> : null}
      </div>
      <AnimatePresence>
        {announced &&
          resumeStop === null &&
          nextStop &&
          cueReady &&
          !scrolling && (
          <motion.button
            aria-label={`Go to ${nextStop.label.slice(6).toLowerCase()}`}
            className="journey-next-button sticky-details"
            // Eases in a beat after the guest stops, and gets out of the way
            // quickly the moment they start moving again.
            initial={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
            animate={{
              opacity: 1,
              y: 0,
              transition: {
                duration: reducedMotion ? 0 : 0.6,
                delay: reducedMotion ? 0 : 0.35,
                ease: [0.22, 1, 0.36, 1]
              }
            }}
            exit={{
              opacity: 0,
              y: reducedMotion ? 0 : 6,
              transition: { duration: reducedMotion ? 0 : 0.28, ease: "easeOut" }
            }}
            onClick={showNextChapter}
            type="button"
          >
            <span className="journey-next-plaque">
              <span className="journey-next-text">{nextStop.label}</span>
              <span className="journey-next-chevron" aria-hidden="true">
                ↓
              </span>
            </span>
            <span className="journey-progress" aria-hidden="true">
              {storyStops.map((stop, index) => (
                <i
                  data-state={
                    index < progressIndex
                      ? "complete"
                      : index === progressIndex
                        ? "current"
                        : undefined
                  }
                  key={stop.id}
                />
              ))}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <MusicToggle />
    </div>
  );
}
