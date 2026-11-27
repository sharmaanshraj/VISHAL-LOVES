# Our Little Universe — A Love Story Written in the Stars

An interactive, mobile-first, anime-inspired seven-chapter romantic web experience built with **React, TypeScript, Vite, Tailwind CSS, GSAP, Framer Motion, and Three.js**. Designed to run 100% client-side with zero backend or paid API keys, and deployable directly to **GitHub Pages**.

---

## The 7 Story Chapters

1. **Chapter 1 – The Arrow of Love**  
   Aim and release a luminous arrow at a floating crystal heart in the night sky (supports both free mouse/touch aim and mobile Guided Aim mode). On impact, the heart shatters into glowing fragments with sakura petals, hearts, screen shake, camera zoom, and a typewriter reveal.
2. **Chapter 2 – The Magical Gate**  
   A Three.js 3D sanctuary gate with hanging lanterns, glowing inlays, and a CSS 3D fallback if WebGL is unavailable. Click **Open the Gate** to swing both doors open in 3D perspective, unveil the starlit fantasy landscape, release butterflies and petals, and orbit around the scene.
3. **Chapter 3 – Our Destiny**  
   Interactive celestial star map displaying two twin stars connected by a constellation, live days-together counter, clickable milestone stars that trigger shooting stars, and inline milestone editing/creation saved in browser storage.
4. **Chapter 4 – 100 Reasons I Love You**  
   3D flip-card deck pre-loaded with 32+ heartfelt, editable love reasons, a **Surprise Reason** randomizer, and the ability to add your own reasons up to 100.
5. **Chapter 5 – The Love Letter**  
   A 3D perspective envelope with a crimson wax seal. Break the seal to slide out the parchment letter with candlelight vignette and animated typewriter prose.
6. **Chapter 6 – Our Memory Gallery**  
   Polaroid gallery with 3D mouse tilt, multi-photo local upload (persisted privately in browser IndexedDB—never uploaded to any server), editable captions & dates, full-screen lightbox, and a Ken Burns Cinema Slideshow mode.
7. **Chapter 7 – The Final Scratch Reveal**  
   A finger/mouse scratch-card foil surface over a glowing framed photo (default romantic artwork or your own locally uploaded photo). At 60% cleared, the remaining foil fades away in a burst of hearts and petals alongside the final message and a **Replay Our Story** button.

---

## Personalization Guide (`src/config/storyConfig.ts`)

Open **`src/config/storyConfig.ts`** to customize everything in one place:
- `girlfriendName` & `myName`
- `relationshipStartDate` (`YYYY-MM-DD`)
- `themeColors`
- `chapter1` & `chapter2` revealed headings and messages
- `chapter3.milestones` (dates, titles, star coordinates, notes)
- `chapter4.reasons` (edit or expand the 32+ reasons)
- `chapter5` (letter salutation, paragraphs, closing, postscript)
- `chapter6.initialPhotos` (captions, dates, default photos)
- `chapter7` (final title, message, signature)
- `music` (track title and optional custom MP3 path)

---

## Adding Your Own Photos & Music

### Personal Photos
- **In-App (Private Browser Storage):** Use **Add Local Photos** in Chapter 6 or **Choose Your Own Photo** in Chapter 7. Images are automatically resized for smooth performance and stored locally inside your browser's IndexedDB—nothing is ever transmitted to a remote server.
- **Static Bundled Photos:** Place image files in `src/assets/images/` and import them inside `src/config/storyConfig.ts`.

### Background Music (Licensed MP3)
- **Built-in Soundtrack:** Includes a procedural Web Audio **Starlight Music Box** synthesizer so music works offline immediately (never autoplays until you press **Music**).
- **In-App MP3 Upload:** Click the **Settings (sliders)** icon in the top-right header and choose **Add Your MP3** to play any local audio file directly in the browser.
- **Static MP3 File:** Place your licensed MP3 at `public/music/our-song.mp3` and set `customMp3Url: './music/our-song.mp3'` inside `src/config/storyConfig.ts`.

---

## Running Locally in VS Code

1. Open the project folder in **VS Code**.
2. Open the integrated terminal (`Ctrl + \`` / `Cmd + \``) and ensure Node.js (v18+) is installed.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the local development server:
   ```bash
   npm run dev
   ```
5. Open the local URL shown in the terminal (e.g. `http://localhost:3000`).
6. To create a production build:
   ```bash
   npm run build
   ```

---

## Uploading to GitHub

1. Create a new repository on GitHub (e.g., `our-little-universe`).
2. In your VS Code terminal inside the project root:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Our Little Universe"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/our-little-universe.git
   git push -u origin main
   ```

---

## Deploying to GitHub Pages

`vite.config.ts` is already configured with `base: './'` so all JavaScript bundles, styles, and generated images resolve accurately on any GitHub Pages subpath (`https://YOUR_USERNAME.github.io/our-little-universe/`).

### Option A: GitHub Actions (Recommended)
1. Create `.github/workflows/deploy.yml` in your repository:
   ```yaml
   name: Deploy to GitHub Pages
   on:
     push:
       branches: ["main"]
   permissions:
     contents: read
     pages: write
     id-token: write
   jobs:
     build-and-deploy:
       environment:
         name: github-pages
         url: ${{ steps.deployment.outputs.page_url }}
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with:
             node-version: 20
         - run: npm ci
         - run: npm run build
         - uses: actions/upload-pages-artifact@v3
           with:
             path: ./dist
         - id: deployment
           uses: actions/deploy-pages@v4
   ```
2. In your GitHub repository go to **Settings → Pages → Source** and select **GitHub Actions**.
3. Push to `main`—your site will build and publish automatically.

### Option B: Manual `gh-pages` Branch
```bash
npm run build
npx gh-pages -d dist
```
Then set **Settings → Pages → Source** to the `gh-pages` branch.
