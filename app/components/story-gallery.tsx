"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, useReducedMotion } from "framer-motion";
import type { StoryPhoto } from "../../lib/story-photos";

const SWIPE_DISTANCE = 60;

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

  return (
    <>
      <ul aria-label={`${label} photographs`} className="story-gallery">
        {photos.map((photo, index) => {
          const ratio = photo.width / photo.height;

          return (
            <li
              className="story-gallery-item"
              key={photo.src}
              style={{ flexGrow: ratio * 100, flexBasis: `calc(var(--gallery-row) * ${ratio.toFixed(3)})` }}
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
                  sizes="(max-width: 640px) 60vw, 280px"
                  src={photo.src}
                />
              </button>
            </li>
          );
        })}
      </ul>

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
