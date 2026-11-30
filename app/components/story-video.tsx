"use client";

import { useEffect, useRef, useState } from "react";
import { setMusicDucked } from "./music-toggle";

export function StoryVideo({
  src,
  poster,
  title,
  length
}: {
  src: string;
  poster: string;
  title: string;
  length: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);

  // Scrolling away from a playing film pauses it, so the music is not left
  // silenced by something nobody is watching.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && !video.paused) video.pause();
      },
      { threshold: 0.2 }
    );
    observer.observe(video);

    return () => {
      observer.disconnect();
      setMusicDucked(false);
    };
  }, []);

  return (
    <figure className="story-video">
      <div className="story-video-frame">
        <video
          aria-label={title}
          controls={started}
          onEnded={() => setMusicDucked(false)}
          onPause={() => setMusicDucked(false)}
          onPlay={() => {
            setStarted(true);
            setMusicDucked(true);
          }}
          playsInline
          poster={poster}
          preload="none"
          ref={videoRef}
          src={src}
        />
        {started ? null : (
          <button
            aria-label={`Play: ${title}`}
            className="story-video-play"
            onClick={() => void videoRef.current?.play()}
            type="button"
          >
            <span className="story-video-play-disc" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M8.5 5.6v12.8a.7.7 0 0 0 1.07.6l10.2-6.4a.7.7 0 0 0 0-1.2L9.57 5a.7.7 0 0 0-1.07.6Z" />
              </svg>
            </span>
            <span className="story-video-play-label">Play</span>
          </button>
        )}
      </div>
      <figcaption>
        {title} <span aria-hidden="true">·</span> {length}
      </figcaption>
    </figure>
  );
}
