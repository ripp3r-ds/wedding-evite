"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ExternalLinkIcon } from "./story-chapter";
import { FrameCorners, OrnamentDivider } from "./royal-ornaments";
import { albumLinks, GUEST_PHOTOS_URL } from "../../lib/story-chapters";
import {
  fetchApprovedWishes,
  submitWish,
  WISH_MESSAGE_MAX,
  WISH_NAME_MAX,
  wishesConfigured,
  type Wish
} from "../../lib/wishes";

type SendState = "idle" | "sending" | "sent" | "failed";

function WishesBox() {
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [sendState, setSendState] = useState<SendState>("idle");
  const [wishes, setWishes] = useState<Wish[] | null>(null);
  const [wishesFailed, setWishesFailed] = useState(false);
  const sending = useRef(false);

  useEffect(() => {
    if (!wishesConfigured) return;

    const controller = new AbortController();
    fetchApprovedWishes(controller.signal)
      .then(setWishes)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Unable to load the wishes.", error);
        setWishesFailed(true);
      });

    return () => controller.abort();
  }, []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const cleanName = name.trim();
    const cleanMessage = message.trim();
    if (!cleanName || !cleanMessage) return;

    // Bots fill every field. Look as though it worked and send nothing.
    if (honeypot) {
      setSendState("sent");
      return;
    }

    sending.current = true;
    setSendState("sending");
    const sent = await submitWish({ name: cleanName, message: cleanMessage });
    sending.current = false;

    if (sent) {
      setMessage("");
      setSendState("sent");
    } else {
      setSendState("failed");
    }
  }

  return (
    <section aria-labelledby="wishes-heading" className="thanks-block">
      <h3 id="wishes-heading">Leave us a wish</h3>

      {wishesConfigured ? (
        <form className="wish-form" onSubmit={onSubmit}>
          <label className="text-field">
            <span>Your name</span>
            <input
              autoComplete="name"
              maxLength={WISH_NAME_MAX}
              name="name"
              onChange={(event) => setName(event.target.value)}
              placeholder="How we should know you"
              required
              value={name}
            />
          </label>

          <label className="text-field">
            <span>Your wish</span>
            <textarea
              maxLength={WISH_MESSAGE_MAX}
              name="message"
              onChange={(event) => {
                setMessage(event.target.value);
                if (sendState !== "sending") setSendState("idle");
              }}
              placeholder="A few words for the two of us"
              required
              rows={4}
              value={message}
            />
            <small className="wish-count" aria-hidden="true">
              {message.length} / {WISH_MESSAGE_MAX}
            </small>
          </label>

          {/* Left empty by people, filled by bots. */}
          <input
            aria-hidden="true"
            autoComplete="off"
            className="wish-trap"
            name="website"
            onChange={(event) => setHoneypot(event.target.value)}
            tabIndex={-1}
            value={honeypot}
          />

          <button className="chapter-link chapter-link-primary" disabled={sendState === "sending"} type="submit">
            {sendState === "sending" ? "Sending…" : "Send our love"}
          </button>

          <p aria-live="polite" className="wish-status" data-state={sendState}>
            {sendState === "sent"
              ? "Thank you. We read every wish, and yours will appear here once we have."
              : sendState === "failed"
                ? "That did not go through. Please try once more."
                : "We read every wish before it appears here."}
          </p>
        </form>
      ) : (
        <p className="wish-status">The wishes box opens very soon.</p>
      )}

      {wishes && wishes.length > 0 ? (
        <ul className="wish-list">
          {wishes.map((wish, index) => (
            <li key={`${index}-${wish.name}`}>
              <blockquote>{wish.message}</blockquote>
              <cite>{wish.name}</cite>
            </li>
          ))}
        </ul>
      ) : wishesFailed ? (
        <p className="wish-status">The wishes could not be loaded just now.</p>
      ) : null}
    </section>
  );
}

export function StoryThanks({ onReplay }: { onReplay: () => void }) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      aria-labelledby="thanks-heading"
      className="rsvp-section event-stop story-thanks"
      id="thanks"
      initial={reducedMotion ? false : { opacity: 0, y: 28 }}
      transition={{ duration: reducedMotion ? 0 : 0.7, ease: [0.22, 1, 0.36, 1] }}
      viewport={{ once: true, amount: 0.12 }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      <div className="mandapam">
        <div className="mandap-roof" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="mandap-body">
          <FrameCorners />

          <div className="rsvp-heading-block">
            <span className="eyebrow">WITH LOVE AND GRATITUDE</span>
            <h2 id="thanks-heading">Thank you</h2>
            <OrnamentDivider className="rsvp-rule" />
            <p>
              <span className="rsvp-telugu" lang="te">ధన్యవాదాలు</span>
              From both of us.
            </p>
          </div>

          <p className="thanks-note">
            Thank you for every blessing, every journey you made to be with us,
            and every moment you made brighter. We were so glad you were there.
          </p>
          <p className="thanks-signature">Rithwik <i>&amp;</i> Kalyani</p>

          <section aria-labelledby="photos-heading" className="thanks-block">
            <h3 id="photos-heading">Your photographs</h3>
            <p>
              Did you take pictures? Add them to our shared album, so we can
              keep the day from every angle.
            </p>
            <a
              className="chapter-link chapter-link-primary"
              href={GUEST_PHOTOS_URL}
              rel="noreferrer"
              target="_blank"
            >
              Add your photos <ExternalLinkIcon />
            </a>
          </section>

          <WishesBox />

          <section aria-labelledby="albums-heading" className="thanks-block">
            <h3 id="albums-heading">Every album</h3>
            <ul className="album-list">
              {albumLinks.map((album) => (
                <li key={album.href}>
                  <a href={album.href} rel="noreferrer" target="_blank">
                    {album.label} <ExternalLinkIcon />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <footer className="story-footer">
        <OrnamentDivider className="footer-rule" />
        <p>Rithwik and Kalyani are grateful you were part of their celebration.</p>
        <small>RITHWIK &amp; KALYANI &middot; OCTOBER 2026</small>
        <div className="story-footer-links">
          <button className="replay-button" onClick={onReplay} type="button">
            Replay the welcome
          </button>
          <Link className="replay-button" href="/invitation">
            Where it began
          </Link>
        </div>
      </footer>
    </motion.section>
  );
}
