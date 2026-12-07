"use client";

import Image from "next/image";
import { chapters } from "../../lib/story-chapters";
import { storyPhotos } from "../../lib/story-photos";

type Backdrop = { id: string; scene: string; src: string; position: string };

// One fixed layer behind the whole story. The chapter under the middle of the
// screen is the one shown, and the photographs crossfade as the guest moves
// on, so there are no colour seams between chapters while scrolling.
export function StoryBackdrop({
  activeIndex,
  thanksSrc
}: {
  activeIndex: number;
  thanksSrc: string;
}) {
  const backdrops: Backdrop[] = [
    ...chapters.map((chapter) => ({
      id: chapter.id,
      scene: chapter.scene,
      src: chapter.backdrop ?? storyPhotos[chapter.photoId].hero.src,
      position: chapter.heroPosition
    })),
    { id: "thanks", scene: "thanks", src: thanksSrc, position: "50% 30%" }
  ];
  // On the welcome, the first chapter's photograph is fetched in advance.
  const current = Math.max(0, activeIndex);

  return (
    <div
      aria-hidden="true"
      className="story-backdrop"
      data-visible={activeIndex >= 0 ? "true" : "false"}
    >
      {backdrops.map((backdrop, index) => (
        <div
          className="story-backdrop-layer"
          data-active={index === current ? "true" : "false"}
          data-scene={backdrop.scene}
          key={backdrop.id}
        >
          {/* Only the current chapter and its neighbours are mounted, which
              keeps the one the guest is leaving for its fade-out and the next
              one already decoded. */}
          {Math.abs(index - current) <= 1 ? (
            <Image
              alt=""
              className="story-backdrop-image"
              fill
              sizes="100vw"
              src={backdrop.src}
              style={{ objectPosition: backdrop.position }}
            />
          ) : null}
        </div>
      ))}
    </div>
  );
}
