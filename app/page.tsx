"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring
} from "framer-motion";
import { WeddingOpening } from "./components/wedding-opening";
import { MusicToggle, requestMusicStart } from "./components/music-toggle";
import { StoryBackdrop } from "./components/story-backdrop";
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

// The landing's maroon until the story starts, then the night the chapter
// photographs fade through.
const LANDING_HALL = "#2b0e12";
const STORY_HALL = "#0b0608";

function Story({ onReplay }: { onReplay: () => void }) {
  return (
    <main className="story">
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
  const [resumeStop, setResumeStop] = useState<string | null | undefined>(
    undefined
  );
  const [openingKey, setOpeningKey] = useState(0);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ container: scrollerRef });
  const progress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 30,
    restDelta: 0.001
  });
  const unlockStory = useCallback(() => {
    setAnnounced(true);
    writeSessionValue(PROGRESS_KEY, "revealed");
  }, []);
  const markOpeningReady = useCallback(() => setOpeningReady(true), []);
  const startMusic = useCallback(() => requestMusicStart(), []);

  // Chapters run to several screens each, so a button that jumps a whole
  // chapter at a time cut the story short. Only the welcome gets one; after
  // that the story is simply scrolled.
  const cueReady = stopIndex < 0 && openingReady;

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

    // The current section is whichever one crosses a thin band across the
    // middle of the screen. Comparing how much of each section is visible
    // favoured the shorter ones, since a chapter several screens tall never
    // shows more than a fraction of itself. Tracked by the browser rather than
    // measured on every scroll event, which forced layout while dragging.
    const covering = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          covering.set(
            entry.target.id,
            entry.isIntersecting ? entry.intersectionRect.height : 0
          );
        }

        let bestId: string | null = null;
        let bestCover = 0;
        for (const id of sectionIds) {
          const cover = covering.get(id) ?? 0;
          if (cover > bestCover) {
            bestCover = cover;
            bestId = id;
          }
        }
        if (bestId === null) return;

        const nextIndex = sectionIds.indexOf(bestId) - 1;
        setStopIndex((current) => (current === nextIndex ? current : nextIndex));
      },
      {
        root: scroller,
        rootMargin: "-45% 0px -45% 0px",
        threshold: [0, 0.01, 0.5, 1]
      }
    );

    sections.forEach((section) => observer.observe(section));

    const onScroll = () => {
      setScrolling(true);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => setScrolling(false), 850);
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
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

  function beginStory() {
    const first = storyStops[0];
    setStopIndex(0);
    window.requestAnimationFrame(() => scrollToStop(first.id));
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
    setOpeningKey((current) => current + 1);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document.querySelector<HTMLButtonElement>(".wax-seal")?.focus();
      });
    });
  }

  return (
    <div
      className="invitation"
      style={{ backgroundColor: stopIndex < 0 ? LANDING_HALL : STORY_HALL }}
    >
      {announced ? (
        <StoryBackdrop activeIndex={stopIndex} thanksSrc={WELCOME_BACKDROP} />
      ) : null}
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
      {announced && stopIndex >= 0 ? (
        <motion.div
          aria-hidden="true"
          className="story-progress"
          style={{ scaleX: reducedMotion ? scrollYProgress : progress }}
        />
      ) : null}
      <AnimatePresence>
        {announced && resumeStop === null && cueReady && !scrolling && (
          <motion.button
            aria-label="Begin our story"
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
            onClick={beginStory}
            type="button"
          >
            <span className="journey-next-plaque">
              <span className="journey-next-text">OUR STORY</span>
              <span className="journey-next-chevron" aria-hidden="true">
                ↓
              </span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
      <MusicToggle />
    </div>
  );
}
