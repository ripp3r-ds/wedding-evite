export type Wish = {
  name: string;
  message: string;
};

export const WISH_NAME_MAX = 60;
export const WISH_MESSAGE_MAX = 300;

const GOOGLE_SCRIPT_URL = process.env.NEXT_PUBLIC_GOOGLE_SCRIPT_URL?.trim();

/** False until the Apps Script web app URL is configured for this build. */
export const wishesConfigured = Boolean(GOOGLE_SCRIPT_URL);

function isWish(value: unknown): value is Wish {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof value.name === "string" &&
    "message" in value &&
    typeof value.message === "string"
  );
}

/** The wishes the couple have approved in the sheet, newest first. */
export async function fetchApprovedWishes(signal?: AbortSignal): Promise<Wish[]> {
  if (!GOOGLE_SCRIPT_URL) return [];

  const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=wishes`, { signal });
  if (!response.ok) throw new Error(`Wishes request failed (${response.status})`);

  const data: unknown = await response.json();
  if (
    typeof data !== "object" ||
    data === null ||
    !("wishes" in data) ||
    !Array.isArray(data.wishes)
  ) {
    throw new Error("The wishes response had an unexpected shape.");
  }

  return data.wishes.filter(isWish).map((wish) => ({
    name: wish.name.slice(0, WISH_NAME_MAX),
    message: wish.message.slice(0, WISH_MESSAGE_MAX)
  }));
}

/**
 * Queues a wish for the sheet. The Apps Script endpoint cannot be read back
 * cross-origin from a POST, so success means "handed to the browser to send",
 * the same trade the RSVP logging made.
 */
export async function submitWish(wish: Wish): Promise<boolean> {
  if (!GOOGLE_SCRIPT_URL) return false;

  const body = JSON.stringify({
    type: "wish",
    name: wish.name,
    message: wish.message,
    timestamp: new Date().toISOString()
  });

  if (
    typeof navigator !== "undefined" &&
    "sendBeacon" in navigator &&
    navigator.sendBeacon(GOOGLE_SCRIPT_URL, body)
  ) {
    return true;
  }

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      body,
      keepalive: true
    });
    return true;
  } catch (error) {
    console.error("Unable to send the wish.", error);
    return false;
  }
}
