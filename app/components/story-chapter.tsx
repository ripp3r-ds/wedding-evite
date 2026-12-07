"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { CelebrationArtefacts, DiyaSprite } from "./celebration-artefacts";
import { FrameCorners, MugguBackdrop, OrnamentDivider } from "./royal-ornaments";
import { StoryGallery } from "./story-gallery";
import { StoryVideo } from "./story-video";
import { WeddingPortrait } from "./wedding-portrait";
import type { StoryChapter } from "../../lib/story-chapters";
import { storyPhotos } from "../../lib/story-photos";

export function ExternalLinkIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      className="map-link-icon"
    >
      <path
        d="M11.5 3.5h5v5m-.5-4.5-7 7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 10.5v4.25A1.75 1.75 0 0 1 13.75 16.5h-8A1.75 1.75 0 0 1 4 14.75v-8A1.75 1.75 0 0 1 5.75 5h4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const RISE_EASE = [0.22, 1, 0.36, 1] as const;

export function StoryChapterCard({ chapter }: { chapter: StoryChapter }) {
  const cardRef = useRef<HTMLElement>(null);
  const inView = useInView(cardRef, { amount: 0.15, margin: "5% 0px" });
  const reducedMotion = useReducedMotion();
  const { hero, photos } = storyPhotos[chapter.photoId];
  // The section itself never fades: an invisible section several screens
  // tall showed the bare page behind it. Only its opening rises into place.
  const rise = (delay: number) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.25 },
          transition: { duration: 0.8, delay, ease: RISE_EASE }
        };

  return (
    <article
      className="event-stop story-chapter"
      data-active={inView ? "true" : "false"}
      data-scene={chapter.scene}
      id={chapter.id}
      ref={cardRef}
    >
      {/* The wedding carries the strongest Telugu identity of the chapters, so
          it is the only one that gets the muggu behind it. */}
      {chapter.scene === "wedding" ? (
        <MugguBackdrop className="event-muggu" />
      ) : null}

      <CelebrationArtefacts
        kind={chapter.artefact}
        seed={chapter.id.length + chapter.number.length * 7}
      />

      <motion.div className="event-portrait" {...rise(0)}>
        <WeddingPortrait
          alt={chapter.heroAlt}
          objectPosition={chapter.heroPosition}
          scene={chapter.scene}
          sizes="(max-width: 640px) 72vw, 240px"
          src={hero.src}
          variant="oval"
        />
        {chapter.scene === "reception" ? (
          <span className="portrait-diya" aria-hidden="true">
            <DiyaSprite />
          </span>
        ) : null}
      </motion.div>

      <motion.div className="event-card" {...rise(0.12)}>
        <FrameCorners />

        <div className="event-card-topline">
          <span className="event-number">
            {chapter.tag ? `${chapter.number} · ${chapter.tag}` : chapter.number}
          </span>
          <span className="event-telugu" lang="te">{chapter.telugu}</span>
        </div>

        <h2 className="event-title">{chapter.title}</h2>
        <OrnamentDivider className="event-rule" />

        <div className="event-date-block">
          <span className="event-day">{chapter.day}</span>
          <span className="event-date-rest">
            <span className="event-month">{chapter.month}</span>
            <span className="event-year">{chapter.year}</span>
          </span>
        </div>
        <time className="event-when" dateTime={chapter.dateTime}>
          {chapter.when}
        </time>

        <p className="event-note">{chapter.note}</p>

        {chapter.place ? <p className="event-place">{chapter.place}</p> : null}
      </motion.div>

      <div className="chapter-body">
        {chapter.video ? (
          <StoryVideo
            length={chapter.video.length}
            poster={chapter.video.poster}
            src={chapter.video.src}
            title={chapter.video.title}
          />
        ) : null}

        <StoryGallery label={chapter.title} photos={photos} />

        <div className="chapter-links">
          {chapter.film ? (
            <a
              className="chapter-link chapter-link-primary"
              href={chapter.film}
              rel="noreferrer"
              target="_blank"
            >
              Watch the full film <ExternalLinkIcon />
            </a>
          ) : null}
          <a
            className={`chapter-link${chapter.film ? "" : " chapter-link-primary"}`}
            href={chapter.album}
            rel="noreferrer"
            target="_blank"
          >
            See every photograph <ExternalLinkIcon />
          </a>
        </div>
      </div>
    </article>
  );
}
