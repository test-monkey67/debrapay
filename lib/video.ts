/**
 * Background video slots. All clips are Pixabay Content Licence: free for
 * commercial use, no attribution required, and modification permitted.
 * They are downloaded into the repo rather than hotlinked, because Pixabay
 * asks you not to hotlink their CDN.
 *
 * Every clip ships two encodes. Both are re-encoded from the publisher's
 * highest-quality source rather than from each other, so neither carries a
 * second generation of compression: 1280 wide at CRF 25 for desktop, 960 at
 * CRF 27 for phones. 960 still covers a 400px viewport at 2.4x, so the
 * phone encode stays sharp rather than looking like a downgrade.
 *
 * Replace with your own footage before launch; see ASSETS.md for the brief.
 */
export const videos = {
  heroMeeting: {
    src: "/video/hero-meeting.mp4",
    srcMobile: "/video/hero-meeting-mobile.mp4",
    poster: "/images/hero-meeting-poster.jpg",
    source: "Pixabay video 46283 (Pixabay Content Licence)",
  },
  conversation: {
    src: "/video/conversation.mp4",
    srcMobile: "/video/conversation-mobile.mp4",
    poster: "/images/conversation-poster.jpg",
    source: "Pixabay video 3135 (Pixabay Content Licence)",
  },
  corporateBuilding: {
    src: "/video/corporate-building.mp4",
    srcMobile: "/video/corporate-building-mobile.mp4",
    poster: "/images/corporate-building-poster.jpg",
    source: "Pixabay video 133366 (Pixabay Content Licence)",
  },
  legal: {
    src: "/video/legal.mp4",
    srcMobile: "/video/legal-mobile.mp4",
    poster: "/images/legal-poster.jpg",
    source: "Pixabay video 198898 (Pixabay Content Licence)",
  },
} as const;
