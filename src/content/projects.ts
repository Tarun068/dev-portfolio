/**
 * All portfolio content lives here. Replace the placeholder entries with real
 * projects: add a `poster` image (put files in /public/work/...), a `vimeoId`
 * (or `youtubeId` / `videoSrc`) for playback, and optionally a short muted
 * `previewSrc` loop that plays on hover. Home slider projects are `featured` and
 * carry a `heroClip`.
 */

export type CategorySlug = "films" | "youtube-socials" | "music-videos" | "motion-stills";
export type Accent = "sun" | "flame" | "sky" | "leaf";

/** Frame shape. Drives aspect ratios in grids and the modal player. */
/** landscape 16:9, vertical 9:16, portrait 4:5, square, wide 2:1; photo 3:2 and photo-tall 2:3 (camera stills). */
export type Shape = "landscape" | "vertical" | "portrait" | "square" | "wide" | "photo" | "photo-tall";

export type Tab = {
  id: string;
  label: string;
  layout: "grid" | "masonry";
  /** Show the projects' titles: over the tiles on hover and under the media in the viewer (default true). */
  titles?: boolean;
};

export type Category = {
  slug: CategorySlug;
  title: string;
  accent: Accent;
  description: string;
  /** "list" = big rows (Films, Music Videos); "tabs" = grids, switchable by the heading words when there are two. */
  layout: "list" | "tabs";
  tabs?: [Tab] | [Tab, Tab];
};

export type Project = {
  slug: string;
  category: CategorySlug;
  /** Which tab the project belongs to, for "tabs" categories. */
  tab?: string;
  title: string;
  director?: string;
  role?: string;
  year?: string;
  shape: Shape;
  /** Stills open as an image, everything else as a video. */
  kind?: "video" | "image";
  vimeoId?: string;
  youtubeId?: string;
  videoSrc?: string;
  previewSrc?: string;
  poster?: string;
  /** Which part of the poster to keep when a frame crops it (CSS object-position), e.g. "30% 50%". */
  posterPosition?: string;
  /** Show in the home slider (currently the films and the music video, client request). */
  featured?: boolean;
  /**
   * The home slider's muted loop: an MP4 about 1080px tall, an optional 4K copy for large
   * screens, and the clip's first frame as its poster.
   */
  heroClip?: { src: string; large?: string; poster: string };
  summary?: string;
};

export const accentHex: Record<Accent, string> = {
  sun: "#fbb03b",
  flame: "#e54141",
  sky: "#2d99ea",
  leaf: "#22b573",
};

export const shapeRatio: Record<Shape, number> = {
  landscape: 16 / 9,
  vertical: 9 / 16,
  portrait: 4 / 5,
  square: 1,
  wide: 2,
  photo: 3 / 2,
  "photo-tall": 2 / 3,
};

export const categories: Category[] = [
  {
    slug: "films",
    title: "Films",
    accent: "sun",
    layout: "list",
    description: "Short films edited and directed by Dev Patel.",
  },
  {
    slug: "youtube-socials",
    title: "Youtube/Socials",
    accent: "flame",
    layout: "tabs",
    tabs: [
      { id: "youtube", label: "Youtube", layout: "grid" },
      { id: "socials", label: "Socials", layout: "masonry" },
    ],
    description: "YouTube edits, reels, shorts and social-first content by Dev Patel.",
  },
  {
    slug: "music-videos",
    title: "Music Videos",
    accent: "sky",
    layout: "list",
    description: "Music videos edited by Dev Patel.",
  },
  {
    // Motion is removed for now (client, 2026-11-28); the address stays /work/motion-stills so it
    // can come back as a second tab ("Motion/Stills") without breaking links.
    slug: "motion-stills",
    title: "Stills",
    accent: "leaf",
    layout: "tabs",
    // No titles on the photos, in the grid or the viewer (client, 2026-11-28): every photo in a
    // series has the same one.
    tabs: [{ id: "stills", label: "Stills", layout: "masonry", titles: false }],
    description: "Still photography by Dev Patel: studio sessions and night shoots.",
  },
];

/** A YouTube video: plays in the viewer, with its full-size YouTube thumbnail (1280×720) as the poster. */
const youtube = (id: string) => ({ youtubeId: id, poster: `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` });

/**
 * The client's home slider clip (public/work/clips: web copies with the black bars cropped off;
 * the originals are in the repo-root /Home_Clips/, not committed). `large` adds the 4K copy.
 */
const heroClip = (slug: string, large = false): Project["heroClip"] => ({
  src: `/work/clips/${slug}.mp4`,
  large: large ? `/work/clips/${slug}-4k.mp4` : undefined,
  poster: `/work/clips/${slug}.jpg`,
});

/** A Youtube-tab video. Titles are cleaned-up versions of the YouTube titles until the client sends final ones. */
const ytVideo = (slug: string, title: string, id: string): Project => ({
  slug,
  category: "youtube-socials",
  tab: "youtube",
  title,
  shape: "landscape",
  ...youtube(id),
});

/** A Socials post: one of the client's designs, opened as an image. */
const socialPost = (slug: string, title: string, shape: Shape): Project => ({
  slug,
  category: "youtube-socials",
  tab: "socials",
  title,
  shape,
  kind: "image",
  poster: `/work/socials/${slug}.jpg`,
});

/** A numbered series of stills (series-01.jpg, series-02.jpg …), opened as images. */
const photoSeries = (series: string, title: string, shapes: Shape[]): Project[] =>
  shapes.map((shape, i) => {
    const slug = `${series}-${String(i + 1).padStart(2, "0")}`;
    return {
      slug,
      category: "motion-stills",
      tab: "stills",
      title,
      shape,
      kind: "image",
      poster: `/work/stills/${slug}.jpg`,
    };
  });

export const projects: Project[] = [
  // Films (client list, 2026-11-18). Posters are the client's stills (public/work/films, up to 3840px).
  {
    slug: "katie",
    category: "films",
    title: "Katie",
    director: "Nathan Edward Wright",
    role: "Editor",
    shape: "landscape",
    ...youtube("D8BByEi_fKE"),
    poster: "/work/films/katie.jpg",
    featured: true,
    heroClip: heroClip("katie"),
    summary: "Katie, an award-winning 48-hour horror film directed by Nathan Edward Wright. Edited by Dev Patel.",
  },
  {
    slug: "the-rat",
    category: "films",
    title: "The Rat",
    director: "Nathan Edward Wright",
    role: "Editor & DIT",
    shape: "landscape",
    ...youtube("qwPbjjoTsWw"),
    poster: "/work/films/the-rat.jpg",
    featured: true,
    heroClip: heroClip("the-rat", true),
    summary: "The Rat, an award-winning student crime film directed by Nathan Edward Wright. Edited by Dev Patel, who was also DIT.",
  },
  {
    slug: "the-visit",
    category: "films",
    title: "The Visit",
    director: "Dev Patel",
    role: "Writer & Editor",
    shape: "landscape",
    ...youtube("0REfNkr_Yt8"),
    poster: "/work/films/the-visit.jpg",
    // Narrow frames (the slider on phones) keep the man in the hat instead of the empty middle.
    posterPosition: "30% 50%",
    featured: true,
    heroClip: heroClip("the-visit"),
    summary: "The Visit, a short film written, directed and edited by Dev Patel.",
  },
  {
    slug: "barkin-dogs",
    category: "films",
    title: "Barkin’ Dogs",
    director: "Nathan Edward Wright",
    role: "Editor",
    shape: "landscape",
    ...youtube("xCi8siWSiqQ"),
    poster: "/work/films/barkin-dogs.jpg",
    // A 16:9 still in the wide home banner: keep the upper part so both actors' heads stay in frame.
    posterPosition: "50% 30%",
    featured: true,
    heroClip: heroClip("barkin-dogs", true),
    summary: "Barkin’ Dogs, a 48-hour comedy short film directed by Nathan Edward Wright. Edited by Dev Patel.",
  },

  // Youtube (client list, 2026-11-23). Order (client, 2026-12-02): Intro Scene, Mad Monkey, Brief
  // History, Security Meetings first, then the rest as before. Connect 4 EP01 added at the top
  // (client, 2026-12-04).
  ytVideo("connect-4-ep01", "Connect 4 EP01", "Vm_BAKRGYE4"),
  ytVideo("intro-scene", "Intro Scene", "04EWTOiujP4"),
  ytVideo("mad-monkey", "Mad Monkey", "u6MF03mHrKg"),
  ytVideo("brief-history", "Brief History", "rdB020siG1o"),
  ytVideo("security-meetings", "Security Meetings", "3GS55lHUf34"),
  ytVideo("dhan-intro", "Dhan Intro", "QZXZDz-RP1E"),
  ytVideo("supported-brokers", "Supported Brokers", "yVB9dkYDLIE"),
  ytVideo("sample-video", "Sample Video", "6nzZ7H-7-Jo"),

  // Socials (client designs, 2026-11-23). Tall posts first so the masonry columns end evenly.
  socialPost("cristiano-ronaldo", "Cristiano Ronaldo", "vertical"),
  socialPost("haaland-record-breaker", "Record Breaker Haaland", "vertical"),
  socialPost("messi-al-hilal", "Messi’s Al Hilal Offer", "vertical"),
  socialPost("womens-day", "Happy Women’s Day", "vertical"),
  socialPost("arsenal-vs-man-city", "Arsenal vs Man City", "square"),
  socialPost("mesut-ozil", "Mesut Özil’s Career", "square"),
  socialPost("fifpro-world-xi", "FIFPro World XI", "portrait"),

  // Music videos (client list, 2026-11-18)
  {
    slug: "toxic-love",
    category: "music-videos",
    title: "Toxic Love",
    director: "Irene Garzón Rollán",
    role: "Editor",
    shape: "landscape",
    ...youtube("kvdL5XRVMEQ"),
    featured: true,
    heroClip: heroClip("toxic-love"),
    summary: "The official music video for A$iia’s “Toxic Love”, directed by Irene Garzón Rollán. Edited by Dev Patel.",
  },

  // Stills (client photos, 2026-11-28). Web copies in public/work/stills; each series stays together,
  // ordered so the masonry columns end evenly.
  ...photoSeries("studio-session", "Studio Session", ["photo", "photo", "photo", "photo", "photo", "photo", "photo", "photo", "photo", "photo"]),
  ...photoSeries("fire-dancer", "Fire Dancer", [
    "photo-tall", "photo-tall", "photo", "photo",
    "photo-tall", "photo-tall", "photo-tall", "photo-tall", "photo-tall", "photo-tall", "photo-tall", "photo-tall",
  ]),
];

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export function getProject(category: string, slug: string) {
  return projects.find((p) => p.category === category && p.slug === slug);
}

export function getProjects(category: CategorySlug, tab?: string) {
  return projects.filter((p) => p.category === category && (tab === undefined || p.tab === tab));
}

export function getFeatured() {
  return projects.filter((p) => p.featured);
}

export function projectHref(p: Pick<Project, "category" | "slug">) {
  return `/work/${p.category}/${p.slug}`;
}

export function categoryHref(slug: CategorySlug) {
  return `/work/${slug}`;
}
