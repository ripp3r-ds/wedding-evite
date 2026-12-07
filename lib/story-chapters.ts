import type { StoryPhotoId } from "./story-photos";

export const GUEST_PHOTOS_URL = "https://photos.app.goo.gl/L3QsaDzuSLdhKc467";

// `objectPosition` is tuned per hero against the 1 / 1.15 oval frame. The
// portrait heroes (2:3) show ~77% of their height and all of their width, so
// only the vertical value matters and is set to land the faces in the upper
// half. The landscape heroes show ~58% of their width, so the horizontal value
// centres the couple and the vertical is left at the top edge.
//
// `backdrop` is the photograph tinted behind the chapter while it is on
// screen. Null uses the hero; set a path from lib/story-photos.ts to use a
// different one.
export const chapters = [
  {
    id: "engagement",
    photoId: "engagement",
    number: "I",
    tag: "",
    title: "Engagement",
    telugu: "నిశ్చితార్థం",
    day: "16",
    month: "OCTOBER",
    year: "2026",
    dateTime: "2026-10-16",
    when: "FRIDAY",
    place: "Andukuru, Guntur District",
    scene: "engagement",
    artefact: "petal",
    heroPosition: "50% 50%",
    heroAlt: "Rithwik and Kalyani at their engagement",
    note: "The first of our celebrations. Two families came together in Andukuru, and everything began here.",
    video: {
      src: "/videos/engagement-glimpse.mp4",
      poster: "/videos/engagement-glimpse-poster.jpg",
      title: "A glimpse of our engagement",
      length: "0:44"
    },
    film: "https://photos.app.goo.gl/ECJTC8khDP6JyEr9A",
    backdrop: null,
    album: "https://photos.app.goo.gl/FEb12hqPH52MpDNA6"
  },
  {
    id: "haldi-kalyani",
    photoId: "haldi-bride",
    number: "II",
    tag: "MORNING",
    title: "Kalyani's Haldi",
    telugu: "మంగళ స్నానం",
    day: "28",
    month: "OCTOBER",
    year: "2026",
    dateTime: "2026-10-28",
    when: "WEDNESDAY",
    place: "",
    scene: "haldi",
    artefact: "marigold",
    heroPosition: "50% 15%",
    heroAlt: "Kalyani laughing as turmeric water is poured over her at her haldi",
    note: "Kalyani's morning began with turmeric, laughter and a great deal of water.",
    video: null,
    film: "https://photos.app.goo.gl/mEiXSgJYdsLBMzUA7",
    backdrop: null,
    album: "https://photos.app.goo.gl/6YtsSXzt5Nf15tWx7"
  },
  {
    id: "haldi-rithwik",
    photoId: "haldi-groom",
    number: "II",
    tag: "EVENING",
    title: "Rithwik's Haldi",
    telugu: "మంగళ స్నానం",
    day: "28",
    month: "OCTOBER",
    year: "2026",
    dateTime: "2026-10-28",
    when: "WEDNESDAY",
    place: "Rithwik's home, Khammam",
    scene: "haldi",
    artefact: "marigold",
    heroPosition: "50% 60%",
    heroAlt: "Rithwik in sunglasses and a kalamkari kurta at his haldi",
    note: "Rithwik's evening: marigolds, turmeric, and cousins with far too many opinions.",
    video: null,
    film: "https://photos.app.goo.gl/RoZHzK65rfyDxiFt9",
    backdrop: null,
    album: "https://photos.app.goo.gl/C1tyorsX1PHm7XbG8"
  },
  {
    id: "wedding",
    photoId: "wedding",
    number: "III",
    tag: "",
    title: "The Wedding",
    telugu: "వివాహం",
    day: "29",
    month: "OCTOBER",
    year: "2026",
    dateTime: "2026-10-29T22:30:00+05:30",
    when: "THURSDAY · 10:30 PM",
    place: "Amaravati Banquet Hall, LB Nagar, Hyderabad",
    scene: "wedding",
    artefact: "thalambralu",
    heroPosition: "47% 0%",
    heroAlt: "Rithwik and Kalyani with folded hands before the deities, smiling at each other",
    note: "The muhurtham was at 10:30 PM. Surrounded by everyone we love, we became husband and wife.",
    video: {
      src: "/videos/wedding-glimpse.mp4",
      poster: "/videos/wedding-glimpse-poster.jpg",
      title: "A glimpse of our wedding",
      length: "0:55"
    },
    film: "https://photos.app.goo.gl/pFu5sEvP17jVz9Uw6",
    backdrop: null,
    album: "https://photos.app.goo.gl/t4rx1iDYX1282VDaA"
  },
  {
    id: "vratham",
    photoId: "vratham",
    number: "IV",
    tag: "",
    title: "Vratham",
    telugu: "వ్రతం",
    day: "30",
    month: "OCTOBER",
    year: "2026",
    dateTime: "2026-10-30",
    when: "FRIDAY · MORNING",
    place: "",
    scene: "vratham",
    artefact: "leaf",
    heroPosition: "50% 0%",
    heroAlt: "Rithwik and Kalyani smiling together in front of a marigold doorway",
    note: "The morning after the wedding, we sat down together for the vratham.",
    video: null,
    film: null,
    backdrop: null,
    album: "https://photos.app.goo.gl/v5U3RKLvW5A3AzY29"
  },
  {
    id: "reception",
    photoId: "reception",
    number: "V",
    tag: "",
    title: "Reception",
    telugu: "విందు",
    day: "30",
    month: "OCTOBER",
    year: "2026",
    dateTime: "2026-10-30T19:00:00+05:30",
    when: "FRIDAY · EVENING",
    place: "Kalluru, Khammam",
    scene: "reception",
    artefact: "diya",
    heroPosition: "45% 0%",
    heroAlt: "Rithwik and Kalyani resting their foreheads together at the reception",
    note: "The last evening of the celebrations. We got to say hello, and thank you, to everyone who came.",
    video: null,
    film: "https://photos.app.goo.gl/esFdVnDVEkP9LAsK9",
    backdrop: null,
    album: "https://photos.app.goo.gl/xnuqVBva3uJQbQ997"
  }
] as const satisfies readonly ({
  id: string;
  photoId: StoryPhotoId;
} & Record<string, unknown>)[];

export type StoryChapter = (typeof chapters)[number];

// Every section after the welcome, in order. The wishes box and the thank-you
// note close the story.
export const storyStops = [
  ...chapters.map((chapter) => ({ id: chapter.id })),
  { id: "thanks" }
] as const;

export const albumLinks = [
  { label: "Engagement", href: chapters[0].album },
  { label: "Kalyani's Haldi", href: chapters[1].album },
  { label: "Rithwik's Haldi", href: chapters[2].album },
  { label: "The Wedding", href: chapters[3].album },
  { label: "Vratham", href: chapters[4].album },
  { label: "Reception", href: chapters[5].album }
] as const;
