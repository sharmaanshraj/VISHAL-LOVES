export interface MilestoneItem {
  id: string;
  date: string;
  title: string;
  message: string;
  starX: number; // 0-100 percentage across celestial canvas
  starY: number; // 0-100 percentage down celestial canvas
}

export interface LoveReasonItem {
  id: string;
  text: string;
  season?: string;
}

export interface MemoryPhotoItem {
  id: string;
  src: string;
  caption: string;
  date: string;
  location?: string;
  isUserUploaded?: boolean;
  imageRotation?: number;
  cropScale?: number;
}

export interface ChapterMeta {
  id: number;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export interface StoryConfig {
  girlfriendName: string;
  myName: string;
  relationshipStartDate: string; // YYYY-MM-DD
  storyTitle: string;
  storySubtitle: string;
  themeColors: {
    midnight: string;
    twilight: string;
    sakura: string;
    lavender: string;
    starlight: string;
  };
  chapters: ChapterMeta[];
  assets: {
    heroSky: string;
    sanctuaryBeyondGate: string;
    heroCameo: string;
    gatePortrait: string;
    destinyAvatar: string;
    myDestinyAvatar: string;
    letterKeepsake: string;
    finalPortrait: string;
  };
  chapter1: {
    instruction: string;
    guidedHint: string;
    revealedHeading: string;
    revealedMessage: string;
  };
  chapter2: {
    gateTitle: string;
    gateSubtitle: string;
    revealedHeading: string;
    revealedMessage: string;
  };
  chapter3: {
    constellationTitle: string;
    constellationSubtitle: string;
    milestones: MilestoneItem[];
  };
  chapter4: {
    heading: string;
    subheading: string;
    reasons: LoveReasonItem[];
  };
  chapter5: {
    heading: string;
    salutation: string;
    paragraphs: string[];
    closing: string;
    postscript: string;
  };
  chapter6: {
    heading: string;
    subheading: string;
    initialPhotos: MemoryPhotoItem[];
  };
  chapter7: {
    heading: string;
    scratchPrompt: string;
    finalTitle: string;
    finalMessage: string;
    finalSignature: string;
  };
  music: {
    trackTitle: string;
    artistName: string;
    /**
     * Place your licensed MP3 inside `/public/music/our-song.mp3` and set
     * `customMp3Url: './music/our-song.mp3'` (or upload directly in the player).
     * When null or unreachable, the built-in Starlight Music Box plays seamlessly.
     */
    customMp3Url: string | null;
  };
}
