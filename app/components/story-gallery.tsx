"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import type { StoryPhoto } from "../../lib/story-photos";

const SWIPE_DISTANCE = 60;

// The summed aspect ratio a row aims for: about two landscapes, a landscape
// and a portrait, or three to four portraits, which on a phone gives rows
// roughly 140px tall.
const ROW_RATIO = 2.5;

// Splits the photographs, in order, into rows whose summed aspect ratios are
// as even as possible. Every row then fills the width exactly, including the
// last one, and the result depends only on the photos, so the server and the
// client agree.
function balancedRows(ratios: readonly number[]): number[][] {
  const count = ratios.length;
  if (count === 0) return [];

  const prefix = [0];
  for (const ratio of ratios) prefix.push(prefix[prefix.length - 1] + ratio);
  const total = prefix[count];
  const rows = Math.min(count, Math.max(1, Math.round(total / ROW_RATIO)));
  const ideal = total / rows;

  // cost[r][i]: best cost of laying the first i photos into r rows.
  const cost = Array.from({ length: rows + 1 }, () =>
    new Array<number>(count + 1).fill(Infinity)
  );
  const split = Array.from({ length: rows + 1 }, () =>
    new Array<number>(count + 1).fill(0)
  );
  cost[0][0] = 0;
  for (let r = 1; r <= rows; r++) {
    for (let i = r; i <= count; i++) {
      for (let start = r - 1; start < i; start++) {
        const sum = prefix[i] - prefix[start];
        const next = cost[r - 1][start] + (sum - ideal) ** 2;
        if (next < cost[r][i]) {
          cost[r][i] = next;
          split[r][i] = start;
        }
      }
    }
  }

  const result: number[][] = [];
  let end = count;
  for (let r = rows; r >= 1; r--) {
    const start = split[r][end];
    result.unshift(Array.from({ length: end - start }, (_, k) => start + k));
    end = start;
  }
  return result;
}

function Lightbox({
  photos,
  label,
  index,
  onChange,
  onClose
}: {
  photos: readonly StoryPhoto[];
  label: string;
  index: number;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion();
  const photo = photos[index];
  const last = photos.length - 1;

  const go = useCallback(
    (direction: 1 | -1) => {
      onChange(Math.min(last, Math.max(0, index + direction)));
    },
    [index, last, onChange]
  );

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    return () => opener?.focus?.();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return createPortal(
    <div
      aria-label={`${label} photographs`}
      aria-modal="true"
      className="lightbox"
      role="dialog"
    >
      <div className="lightbox-bar">
        <span className="lightbox-count">
          {index + 1} / {photos.length}
        </span>
        <button
          aria-label="Close the photographs"
          className="lightbox-close"
          onClick={onClose}
          ref={closeRef}
          type="button"
        >
          ×
        </button>
      </div>

      <motion.div
        className="lightbox-stage"
        drag={reducedMotion ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.35}
        key={photo.src}
        onDragEnd={(_, info) => {
          if (info.offset.x < -SWIPE_DISTANCE) go(1);
          else if (info.offset.x > SWIPE_DISTANCE) go(-1);
        }}
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
      >
        <Image
          alt={`${label}, photograph ${index + 1} of ${photos.length}`}
          className="lightbox-image"
          draggable={false}
          fill
          priority
          sizes="100vw"
          src={photo.src}
        />
      </motion.div>

      <button
        aria-label="Previous photograph"
        className="lightbox-nav lightbox-prev"
        disabled={index === 0}
        onClick={() => go(-1)}
        type="button"
      >
        ‹
      </button>
      <button
        aria-label="Next photograph"
        className="lightbox-nav lightbox-next"
        disabled={index === last}
        onClick={() => go(1)}
        type="button"
      >
        ›
      </button>
    </div>,
    document.body
  );
}

export function StoryGallery({
  photos,
  label
}: {
  photos: readonly StoryPhoto[];
  label: string;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const close = useCallback(() => setOpenIndex(null), []);
  const reducedMotion = useReducedMotion();
  const ratios = useMemo(
    () => photos.map((photo) => photo.width / photo.height),
    [photos]
  );
  const rows = useMemo(() => balancedRows(ratios), [ratios]);

  return (
    <>
      <div aria-label={`${label} photographs`} className="story-gallery" role="group">
        {rows.map((row) => (
          <ul className="story-gallery-row" key={row[0]}>
            {row.map((index, column) => {
              const photo = photos[index];
              const ratio = ratios[index];

              return (
                <motion.li
                  className="story-gallery-item"
                  initial={reducedMotion ? false : { opacity: 0, y: 18 }}
                  key={photo.src}
                  // Each tile is as wide as its share of the row's summed
                  // ratio, and the matching aspect ratio gives every tile in
                  // the row the same height.
                  style={{ aspectRatio: ratio, flex: `${ratio} 1 0%` }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.6,
                    delay: reducedMotion ? 0 : column * 0.08,
                    ease: [0.22, 1, 0.36, 1]
                  }}
                  viewport={{ once: true, amount: 0.3 }}
                  whileInView={{ opacity: 1, y: 0 }}
                >
                  <button
                    aria-label={`Open photograph ${index + 1} of ${photos.length}`}
                    onClick={() => setOpenIndex(index)}
                    type="button"
                  >
                    <Image
                      alt=""
                      fill
                      loading="lazy"
                      sizes="(max-width: 640px) 70vw, 320px"
                      src={photo.src}
                    />
                  </button>
                </motion.li>
              );
            })}
          </ul>
        ))}
      </div>

      {openIndex === null ? null : (
        <Lightbox
          index={openIndex}
          label={label}
          onChange={setOpenIndex}
          onClose={close}
          photos={photos}
        />
      )}
    </>
  );
}
