/**
 * Every photographic slot on the site, in one place.
 *
 * Two rules:
 *
 * 1. Slots are named for their SUBJECT, not for the page that first used
 *    one. Naming them after pages is how a photograph of house keys ended
 *    up illustrating savings pots: the name stopped describing the picture.
 * 2. One photograph, one slot, one place on the site. Nothing is reused
 *    across two different ideas.
 *
 * `src` currently points at free-licensed stand-in photography so the build
 * looks finished. Replace each with your own shoot at the stated spec and
 * nothing else in the codebase has to change. See ASSETS.md for the brief.
 */
export type ImageSlot = {
  id: string;
  src: string;
  alt: string;
  /** Intrinsic size to request/serve. */
  width: number;
  height: number;
};

const unsplash = (photo: string, w: number) =>
  `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=${w}&q=80`;

/**
 * 1600 wide. Large enough that the widest slot is not upscaling, small
 * enough that the optimizer can fetch it inside its timeout: at 2000 the
 * dev server started aborting fetches once the home page carried this many
 * remote images, and every photo silently failed to appear.
 */
const landscape = (id: string, photo: string, alt: string): ImageSlot => ({
  id,
  src: unsplash(photo, 1600),
  alt,
  width: 1600,
  height: 1067,
});

export const images = {
  // ---- Home ---------------------------------------------------------
  officeColleagues: landscape(
    "office-colleagues",
    "photo-1758691737278-3af15b37af48",
    "Two colleagues talking something through in an office",
  ),
  newHome: landscape(
    "new-home",
    "photo-1758523671285-9ff3f4e0ff38",
    "A couple at the door of the home they have just moved into",
  ),
  keys: landscape(
    "keys",
    "photo-1722487631997-cf1e0f92c2c4",
    "Keys resting in an open hand",
  ),
  monthlyPlanner: landscape(
    "monthly-planner",
    "photo-1435527173128-983b87201f4d",
    "An open monthly planner on a wooden desk",
  ),
  signingPaperwork: landscape(
    "signing-paperwork",
    "photo-1562564055-71e051d33c19",
    "Two people going through paperwork and signing it",
  ),
  walletAndNotes: landscape(
    "wallet-and-notes",
    "photo-1551260627-fd1b6daa6224",
    "A person holding a leather wallet and banknotes",
  ),
  /** Overlaid with text: needs a quiet left third and no busy highlights. */
  columnedBuilding: landscape(
    "columned-building",
    "photo-1669251921941-ae3645715017",
    "A columned building with a flag flying above it",
  ),
  towers: landscape(
    "towers",
    "photo-1709050939155-78bb8f4c9fef",
    "Two tall buildings standing side by side",
  ),

  // ---- Current account ----------------------------------------------
  deskPair: landscape(
    "desk-pair",
    "photo-1713947506827-c646da3ad1db",
    "Two people going through figures on a laptop at a desk",
  ),
  billsAhead: landscape(
    "bills-ahead",
    "photo-1606327054476-256fc9690fe2",
    "A planner open on the month ahead",
  ),

  // ---- Savings -------------------------------------------------------
  officeLounge: landscape(
    "office-lounge",
    "photo-1706074797611-a02f9ed06439",
    "A quiet meeting corner with soft seating",
  ),
  journalPlanning: landscape(
    "journal-planning",
    "photo-1621610085626-0ceec4fc7480",
    "A journal, laptop and coffee on a desk, mid-task",
  ),

  // ---- Joint accounts -------------------------------------------------
  coupleWalking: landscape(
    "couple-walking",
    "photo-1767487196225-ba9b9cb23f1c",
    "Two people walking together along a waterfront",
  ),
  meetingRoom: landscape(
    "meeting-room",
    "photo-1706074740295-d7a79c079562",
    "A glass-walled meeting room with a table and chairs",
  ),
  workingAlone: landscape(
    "working-alone",
    "photo-1450101499163-c8848c66ca85",
    "A person working through a document on their own",
  ),

  // ---- Loans ----------------------------------------------------------
  readingByWindow: landscape(
    "reading-by-window",
    "photo-1529016912215-a4c95c80d1dc",
    "A person reading by a window, taking their time over something",
  ),

  // ---- Investments ----------------------------------------------------
  readingBook: landscape(
    "reading-book",
    "photo-1527963841590-34ea3172750d",
    "A person holding an open book",
  ),
  quietDesk: landscape(
    "quiet-desk",
    "photo-1493934558415-9d19f0b2b4d2",
    "A clear desk with a screen and a notebook",
  ),

  // ---- Composite tiles: photography carrying a UI fragment ------------
  phoneInHand: landscape(
    "phone-in-hand",
    "photo-1570101945621-945409a6370f",
    "Someone checking their phone on a city street",
  ),
  planeAtGate: landscape(
    "plane-at-gate",
    "photo-1553619948-505cc1cdc320",
    "An aircraft parked at the gate before boarding",
  ),
  shopTill: landscape(
    "shop-till",
    "photo-1612012060754-3bc6e8610eb9",
    "A till on the counter of an independent shop",
  ),
  holidayCoast: landscape(
    "holiday-coast",
    "photo-1761560054968-c4b0d60d1ff0",
    "Sunset over the sea",
  ),
  phoneCall: landscape(
    "phone-call",
    "photo-1503324010925-71cfe52dad2a",
    "Someone taking a call",
  ),
  movingIn: landscape(
    "moving-in",
    "photo-1772724317350-520faccb15e6",
    "People carrying boxes into a new building",
  ),
  postArriving: landscape(
    "post-arriving",
    "photo-1613985964670-1d5cab6d8cc4",
    "Post stacked and waiting to be opened",
  ),

  // ---- Business -------------------------------------------------------
  workshopWall: landscape(
    "workshop-wall",
    "photo-1731694411560-050e5b91e943",
    "Tools hung in order on a workshop wall",
  ),
  tailorAtLaptop: landscape(
    "tailor-at-laptop",
    "photo-1753164597612-5e71b83fda91",
    "The owner of a tailoring shop working at a laptop between fittings",
  ),
  benchTools: landscape(
    "bench-tools",
    "photo-1530124566582-a618bc2615dc",
    "Tools laid out on a workbench",
  ),
} satisfies Record<string, ImageSlot>;

export type ImageKey = keyof typeof images;
