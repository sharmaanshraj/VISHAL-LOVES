import heroSkyImg from '../assets/images/anime_night_sky_hero_1795267093242.jpg';
import sanctuaryImg from '../assets/images/fantasy_sanctuary_beyond_gate_1795267092710.jpg';
import { StoryConfig } from '../types/story';

// User-provided personal photographs (stored locally in public/assets/aistudio)
const PHOTO_GARDEN_SAREE = './assets/aistudio/WhatsApp_Image_2026-11-25_at_9.40.09_PM_9a075ffa.jpeg';
const PHOTO_GOLDEN_LIGHTS = './assets/aistudio/WhatsApp_Image_2026-11-25_at_9.40.10_PM_4cfa5e64.jpeg';
const PHOTO_FLORAL_EVENING = './assets/aistudio/WhatsApp_Image_2026-11-25_at_9.40.12_PM_48a57380.jpeg';
const PHOTO_JHUMKA_GREEN = './assets/aistudio/vishal_img.jpg_8b99d725.jpeg';
const PHOTO_YELLOW_DUPATTA = './assets/aistudio/WhatsApp_Image_2026-11-25_at_9.40.11_PM__1__13e03ff0.jpeg';
const PHOTO_CUTE_GLASSES = './assets/aistudio/WhatsApp_Image_2026-11-25_at_9.40.11_PM_035c1976.jpeg';
const PHOTO_GATE_SAREE = './assets/aistudio/WhatsApp_Image_2026-11-25_at_10.06.13_PM_bc3e93da.jpeg';
const PHOTO_CHIKKU_DESTINY = './assets/aistudio/WhatsApp_Image_2026-11-25_at_10.23.21_PM_a43d644e.jpeg';
const PHOTO_SUNSET_GLOW = './assets/aistudio/WhatsApp_Image_2026-11-25_at_10.08.45_PM_713a0cd2.jpeg';
const PHOTO_HEART_HANDS = './assets/aistudio/WhatsApp_Image_2026-11-25_at_10.08.44_PM_5be84456.jpeg';
const PHOTO_IVORY_SAREE = './assets/aistudio/WhatsApp_Image_2026-11-25_at_10.06.14_PM_ad6574fa.jpeg';

/**
 * ============================================================================
 * PERSONALIZATION CONFIGURATION FILE
 * ============================================================================
 * Edit this single file to customize names, dates, messages, 30+ love reasons,
 * timeline milestones, gallery captions, final message, music, and colors.
 */
export const storyConfig: StoryConfig = {
  girlfriendName: 'Sneha',
  myName: 'chikkuuu...',
  relationshipStartDate: '2023-06-14',
  storyTitle: 'Our Little Universe',
  storySubtitle: 'A Love Story Written in the Stars',

  themeColors: {
    midnight: '#070918',
    twilight: '#121530',
    sakura: '#f472b6',
    lavender: '#c4b5fd',
    starlight: '#fbbf24',
  },

  chapters: [
    {
      id: 1,
      title: 'Chapter 1: The Arrow of Love',
      shortTitle: 'The Arrow',
      subtitle: 'Strike the crystal heart suspended in the midnight sky',
    },
    {
      id: 2,
      title: 'Chapter 2: The Magical Gate',
      shortTitle: 'The Gate',
      subtitle: 'Step beyond the lantern-lit threshold into our sanctuary',
    },
    {
      id: 3,
      title: 'Chapter 3: Our Destiny',
      shortTitle: 'Our Destiny',
      subtitle: 'Two stars bound by constellations and shared moments',
    },
    {
      id: 4,
      title: 'Chapter 4: 100 Reasons I Love You',
      shortTitle: '100 Reasons',
      subtitle: 'Flip through the quiet truths written in my heart',
    },
    {
      id: 5,
      title: 'Chapter 5: The Love Letter',
      shortTitle: 'The Letter',
      subtitle: 'Break the wax seal to read words kept only for you',
    },
    {
      id: 6,
      title: 'Chapter 6: Our Memory Gallery',
      shortTitle: 'Memories',
      subtitle: 'Frames of light, laughter, and the days we never want to fade',
    },
    {
      id: 7,
      title: 'Chapter 7: The Final Scratch Reveal',
      shortTitle: 'Final Reveal',
      subtitle: 'Clear the stardust veil to uncover our favorite promise',
    },
  ],

  assets: {
    heroSky: heroSkyImg,
    sanctuaryBeyondGate: sanctuaryImg,
    heroCameo: PHOTO_JHUMKA_GREEN,
    gatePortrait: PHOTO_GATE_SAREE,
    destinyAvatar: PHOTO_JHUMKA_GREEN,
    myDestinyAvatar: PHOTO_CHIKKU_DESTINY,
    letterKeepsake: PHOTO_FLORAL_EVENING,
    finalPortrait: PHOTO_GARDEN_SAREE,
  },

  chapter1: {
    instruction: 'Draw back the bow and aim for the glowing heart above.',
    guidedHint: 'Guided Aim active — tap anywhere or press Shoot to strike the heart.',
    revealedHeading: 'You unlocked our sky, Sneha.',
    revealedMessage:
      'Out of eight billion wandering constellations, somehow my orbit bent toward yours. Every quiet evening, every shared laugh under warm lights, every gentle glance turned an ordinary world into a sky worth wishing on.',
  },

  chapter2: {
    gateTitle: 'The Sanctuary of Paper Lanterns',
    gateSubtitle: 'Behind these carved doors waits the night we promised to keep.',
    revealedHeading: 'Welcome into our secret world.',
    revealedMessage:
      'Whenever life grows loud or hurried, this sanctuary belongs only to us—where cherry blossoms drift upward like embers, lanterns remember our wishes, and time slows down just enough for me to hold your hand.',
  },

  chapter3: {
    constellationTitle: 'Two Stars, One Constellation',
    constellationSubtitle: 'Click any star along our path to summon a shooting star.',
    milestones: [
      {
        id: 'm1',
        date: '2023-06-14',
        title: 'The First Evening We Talked',
        message:
          'What started as a simple conversation stretched past midnight, and I already knew I wanted to hear your voice every day after.',
        starX: 16,
        starY: 62,
      },
      {
        id: 'm2',
        date: '2023-08-03',
        title: 'Laughter Under Golden Lights',
        message:
          'Walking beneath curtains of warm street lights, you laughed behind your hand and made the whole city feel like ours.',
        starX: 34,
        starY: 36,
      },
      {
        id: 'm3',
        date: '2023-11-19',
        title: 'Bloom in the Garden',
        message:
          'Surrounded by wildflowers in your royal blue saree, even the brightest blossoms could not compete with your grace.',
        starX: 54,
        starY: 58,
      },
      {
        id: 'm4',
        date: '2024-04-07',
        title: 'Dusk Walks & Soft Breezes',
        message:
          'Even an ordinary evening walk felt like a quiet movie scene because you were standing right beside me.',
        starX: 71,
        starY: 30,
      },
      {
        id: 'm5',
        date: '2025-02-14',
        title: 'Still My Favorite Adventure',
        message:
          'Through every season since, you have remained my safest harbor and my brightest horizon.',
        starX: 86,
        starY: 50,
      },
    ],
  },

  chapter4: {
    heading: '100 Reasons I Love You',
    subheading: 'Thirty-two chapters of my affection—with room for a hundred more.',
    reasons: [
      { id: 'r1', text: 'The way your eyes light up right before you tell me about something you love.', season: 'Always' },
      { id: 'r2', text: 'How even a five-minute phone call with you can turn a heavy day completely weightless.', season: 'Everyday' },
      { id: 'r3', text: 'Your quiet kindness to strangers, animals, and anyone who crosses your path.', season: 'Heart' },
      { id: 'r4', text: 'The soft laugh you let out when you hide your smile behind your hand.', season: 'Laughter' },
      { id: 'r5', text: 'How safe and unhurried it feels just sitting beside you in comfortable silence.', season: 'Stillness' },
      { id: 'r6', text: 'The way you remember tiny details I mentioned weeks ago.', season: 'Care' },
      { id: 'r7', text: 'Your courage when facing things that scare you, one steady step at a time.', season: 'Strength' },
      { id: 'r8', text: 'How you squeeze my hand twice when you do not want to let go yet.', season: 'Touch' },
      { id: 'r9', text: 'Your morning voice when you are still half-dreaming.', season: 'Morning' },
      { id: 'r10', text: 'The genuine warmth in your smile whenever we spot each other from afar.', season: 'Reunion' },
      { id: 'r11', text: 'How you notice the moon, clouds, and pretty skies and immediately point them out to me.', season: 'Sky' },
      { id: 'r12', text: 'Your playful stubbornness over the last bite of dessert.', season: 'Sweetness' },
      { id: 'r13', text: 'The way you make ordinary evening walks feel like miniature adventures.', season: 'Joy' },
      { id: 'r14', text: 'How honestly you listen without rushing to fix everything.', season: 'Grace' },
      { id: 'r15', text: 'The little dance you do whenever your favorite song starts playing.', season: 'Music' },
      { id: 'r16', text: 'Your curiosity about the world and the thoughtful questions you ask.', season: 'Wonder' },
      { id: 'r17', text: 'How you always ask if I got home safely, no matter how late it is.', season: 'Care' },
      { id: 'r18', text: 'The peaceful feeling of resting my head near yours after a long week.', season: 'Home' },
      { id: 'r19', text: 'Your patience with my quirks and the way you tease me gently about them.', season: 'Warmth' },
      { id: 'r20', text: 'How fiercely loyal you are to the people you hold dear.', season: 'Heart' },
      { id: 'r21', text: 'The tiny sparkle of excitement in your expression when we plan our next trip.', season: 'Future' },
      { id: 'r22', text: 'How you turn rainy afternoons into the coziest memories of the year.', season: 'Seasons' },
      { id: 'r23', text: 'Your creative eye for beauty in things most people walk right past.', season: 'Wonder' },
      { id: 'r24', text: 'The comforting scent that lingers on my jacket after you borrow it.', season: 'Warmth' },
      { id: 'r25', text: 'How you make me want to be gentler, braver, and kinder every single day.', season: 'Growth' },
      { id: 'r26', text: 'The effortless elegance you carry in every saree, sundress, and quiet smile.', season: 'Grace' },
      { id: 'r27', text: 'The way you look at the night sky as if every star holds a secret.', season: 'Stars' },
      { id: 'r28', text: 'How effortless it is to imagine growing old and still laughing with you.', season: 'Forever' },
      { id: 'r29', text: 'Your honesty, even when the truth takes vulnerability to say aloud.', season: 'Trust' },
      { id: 'r30', text: 'The way your fingers naturally lace into mine while we walk.', season: 'Touch' },
      { id: 'r31', text: 'How you celebrate my smallest victories as if they were milestones.', season: 'Support' },
      { id: 'r32', text: 'Simply because you are entirely, wonderfully you—and I get to love you.', season: 'Always' },
    ],
  },

  chapter5: {
    heading: 'A Letter Sealed in Starlight',
    salutation: 'Dearest Sneha,',
    paragraphs: [
      'Sometimes I catch myself looking at you in the middle of an ordinary afternoon and wondering how I got so lucky to share this timeline with you.',
      'Before you, days moved quickly—blurring from one week to the next. With you, even the smallest moments feel worth framing: your laughter beneath glowing street lights, quiet garden walks, and the peace of knowing someone understands my heart without a single extra word.',
      'Thank you for your patience, your laughter, your gentle spirit, and every bright little universe you create just by walking into a room. No matter how many seasons turn or how far our paths stretch, I promise to keep choosing you—in the grand adventures and in all the quiet Tuesdays in between.',
    ],
    closing: 'Forever yours across every sky,',
    postscript: 'P.S. Every star in this little universe was placed here thinking of your smile.',
  },

  chapter6: {
    heading: 'Our Memory Gallery',
    subheading:
      'Every photograph framed in starlight. Click any polaroid to expand, edit captions and dates, add more local photos, or launch the cinema slideshow.',
    initialPhotos: [
      {
        id: 'mem-1',
        src: PHOTO_JHUMKA_GREEN,
        caption: 'Emerald silk, gold jhumkas, and timeless grace',
        date: '2024-10-25',
        location: 'Festive Evening',
      },
      {
        id: 'mem-2',
        src: PHOTO_GARDEN_SAREE,
        caption: 'Surrounded by wildflowers in royal violet & sapphire',
        date: '2024-09-18',
        location: 'Blossom Garden',
      },
      {
        id: 'mem-3',
        src: PHOTO_FLORAL_EVENING,
        caption: 'Twilight breeze beneath the willow trees',
        date: '2024-07-12',
        location: 'Evening Park',
      },
      {
        id: 'mem-4',
        src: PHOTO_GOLDEN_LIGHTS,
        caption: 'Laughing beneath a canopy of golden fairy lights',
        date: '2024-11-01',
        location: 'Night Lights Walk',
      },
      {
        id: 'mem-5',
        src: PHOTO_YELLOW_DUPATTA,
        caption: 'Soft afternoon sunlight and that unforgettable gaze',
        date: '2024-08-09',
        location: 'Golden Hour',
        imageRotation: -90,
        cropScale: 1.38,
      },
      {
        id: 'mem-6',
        src: PHOTO_CUTE_GLASSES,
        caption: 'My favorite playful smile in glasses',
        date: '2024-12-03',
        location: 'Cozy Afternoon',
        imageRotation: -90,
        cropScale: 1.44,
      },
      {
        id: 'mem-7',
        src: PHOTO_GATE_SAREE,
        caption: 'Radiant afternoon sunlight in sage-teal silk',
        date: '2025-01-18',
        location: 'Sunlit Courtyard',
      },
      {
        id: 'mem-8',
        src: PHOTO_IVORY_SAREE,
        caption: 'Golden-ivory saree, doves, and quiet starlight',
        date: '2025-02-02',
        location: 'Golden Reverie',
      },
      {
        id: 'mem-9',
        src: PHOTO_HEART_HANDS,
        caption: 'A blossom by your ear and a heart shaped just for us',
        date: '2025-02-10',
        location: 'Sweetest Moment',
      },
      {
        id: 'mem-10',
        src: PHOTO_SUNSET_GLOW,
        caption: 'Warm golden-hour glow in your eyes',
        date: '2025-02-14',
        location: 'Sunset Daydream',
        imageRotation: -90,
        cropScale: 1.38,
      },
    ],
  },

  chapter7: {
    heading: 'The Final Promise',
    scratchPrompt: 'Gently brush away the stardust foil with your finger or mouse',
    finalTitle: 'Written in Every Star Above Us',
    finalMessage:
      'Wherever tomorrow takes us, my favorite place in the entire universe will always be right beside you. Thank you for being my story, my peace, and my forever.',
    finalSignature: 'With all my love, chikkuuu...',
  },

  music: {
    trackTitle: 'Starlight Nocturne (Music Box)',
    artistName: 'Our Little Universe OST',
    customMp3Url: null,
  },
};
