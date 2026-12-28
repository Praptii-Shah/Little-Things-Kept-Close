<div align="center">

# little things, kept close

*Two quiet jars for the year you are living.*

A privacy-first memory-jar keepsake and digital scrapbook with client-side end-to-end encryption.<br />
Collect moments of gratitude and reflection, seal letters to your future self, and revisit them in a quiet year-end ritual.

<br />

![React](https://img.shields.io/badge/React-19-26211c?style=flat-square&logo=react&logoColor=e7c97e)
![TypeScript](https://img.shields.io/badge/TypeScript-7-26211c?style=flat-square&logo=typescript&logoColor=e7c97e)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-26211c?style=flat-square&logo=tailwindcss&logoColor=e7c97e)
![Vite](https://img.shields.io/badge/Vite-8-26211c?style=flat-square&logo=vite&logoColor=e7c97e)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-26211c?style=flat-square&logo=firebase&logoColor=e7c97e)
![Encryption](https://img.shields.io/badge/E2EE-AES--256--GCM-6c7f67?style=flat-square)

</div>

---

## Philosophy

Some moments deserve to be celebrated. Some deserve to be understood.

**Little Things, Kept Close** is designed to feel like warm sunlit stationery rather than a feed. There are no likes, streaks, or algorithmic nudges — only two sculptural glass jars waiting on a quiet shelf, encrypted on your device before a single word ever leaves your hands.

---

## Highlights

### Two Interactive Memory Jars
- **Gratitude Jar** — small joys, quiet kindnesses, and light worth holding onto.
- **Reflection Jar** — challenges, honest moments, and lessons carried forward.
- Tactile glass jars with cork animations, gentle Web Audio sound effects, and a HiDPI particle canvas that responds smoothly to both mouse and touch (with scroll-safe touch interaction around the jars on mobile).
- Daily gentle pick limit so revisiting your jars stays intentional and unhurried.

### Digital Scrapbook & Print-Ready PDF Export
- Write freely or start from gentle prompts across customizable paper tones (`ivory`, `linen`, `blush`, `sage`, `lavender`, `espresso`), typography, and page frames.
- Add freely draggable, resizable photos (clean, matted, or Polaroid frames) with washi tape accents, stickers, extra lined/blank sheets, and a transparent drawing layer (pen, highlighter, and glow markers).
- Export keepsake covers and full scrapbooks as crisp, high-resolution A4 PDFs with automatic word wrapping and lossless rendering.

### Four Animated Atmospheres
A single circular button in the header cycles through four complete visual moods using a circular iris View Transition expanding from the button (with radial stardust burst, halo ring, morphing icon, and optional gentle chime):

| Atmosphere | Mode | Mood |
| :--- | :--- | :--- |
| **Warm Ivory** | Light | Sunlit parchment & honey gold |
| **Candlelight** | Dark | Warm amber glow after dusk |
| **Botanical Sage** | Light | Quiet eucalyptus & morning mist |
| **Midnight Twilight** | Dark | Deep night sky with softly twinkling stars |

### 365 Daily Quotes
- One unique quote for every single day of the year — a mix of verified literary excerpts (with authors) and original quiet daily reflections.
- DST-safe calendar-day rotation, dedicated quote card modal, one-click copy, and the ability to browse ahead.

### Letter to Future Me
- Seal time-capsule letters beneath a wax seal until any future date you choose.
- Add a privacy-clean **Google Calendar** reminder link directly from the card — event titles always use a generic label (`"Open your Letter to Future Me"`), never exposing any of your written text.

### Year-End Ritual, My Firsts & Live Preview
- **Year-End Ritual** — revisit your saved keepsakes, reflections, and achievements when the December ritual unlocks.
- **My Firsts** — capture milestones and small firsts across the year.
- **Explore Live Preview** — right above the sign-in form so visitors can try the full experience with sample entries directly in the browser with zero sign-up required.

---

## Privacy & Encryption

Your memories are encrypted **in the browser before syncing**. Neither Firebase nor any server ever receives your passphrase or readable entries.

- **Key Derivation**: `PBKDF2-SHA256` with **310,000 iterations** via the Web Crypto API.
- **Encryption**: **AES-256-GCM** envelope encryption using a randomly generated master key wrapped by both your passphrase and a formatted recovery key (`LTK-XXXX-...`).
- **Passphrase Policy**: New or changed vault passphrases require at least **12 characters** (existing users with shorter passphrases can still unlock).
- **Local Hygiene**: Diary text (`bodyLines`) is never persisted to `localStorage`; legacy layout caches are automatically scrubbed on load.
- **Database Isolation**: Strict `firestore.rules` enforce per-user document ownership and schema validation across profiles, vaults, memories, scrapbook pages, and ritual records.
- **Atmosphere Sync**: Rich 4-theme choice is stored locally (`ltk-atmosphere`) while polarity (`light` / `dark`) syncs to your profile.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **UI & Framework** | React 19, TypeScript, Vite 8 |
| **Styling & Motion** | Tailwind CSS 4, Framer Motion, View Transitions API |
| **Icons** | Lucide React |
| **Cryptography** | Native Web Crypto API (`PBKDF2-SHA256`, `AES-256-GCM`) |
| **Auth & Storage** | Firebase Authentication (Email/Password & Google), Cloud Firestore |
| **Export & Media** | `jspdf`, HiDPI HTML5 Canvas |
| **Server Entry** | Express (`server.ts`) for local dev middleware & static serving |

---

## Project Structure

```text
├── public/                 # Static public assets
├── src/
│   ├── assets/             # Bundled editorial imagery
│   ├── components/         # MemoryJar, Header, AtmosphereButton, Modals, Scrapbook tools
│   ├── data/               # 365 daily quotes, live preview demo data
│   ├── lib/                # crypto, firebase, atmosphere, scrapbookPdf, export, sound, season
│   ├── pages/              # Auth, VaultGate, Home, JarDetail, PickChit, Scrapbook,
│   │                       # MyFirsts, MyMemories, Ritual, Settings
│   ├── types/              # Shared TypeScript interfaces & vault limits
│   ├── App.tsx             # App shell, routing state, footer, modals
│   └── index.css           # Tailwind v4 styles & 4-atmosphere CSS themes
├── firestore.rules         # Strict per-user Firestore security rules
├── firebase-blueprint.json # Firestore schema blueprint
├── metadata.json           # App metadata
├── server.ts               # Express server entry point
└── vite.config.ts          # Vite configuration & static asset copier
```

---

## Getting Started

### Prerequisites
- **Node.js** 20+ (or **Bun**)
- A **Firebase** project with **Authentication** (Email/Password and/or Google) and **Cloud Firestore** enabled

### Local Development

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (see .env.example)
cp .env.example .env

# 3. Start the development server
npm run dev
```

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the local development server (`tsx server.ts`) |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run clean` | Remove build artifacts (`dist`, `server.js`) |

---

## Deploying to Vercel

This project builds cleanly as a Vite SPA:

1. Push your repository to **GitHub**.
2. Import the repository in **Vercel** — it will auto-detect **Vite**.
3. Confirm the build settings:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Add your deployed Vercel domain to **Firebase Console → Authentication → Settings → Authorized domains** so Google sign-in works seamlessly.
5. Every subsequent push to your connected branch automatically refreshes your live site.

---

## Future Improvements

- Optional, strictly opt-in year-end reflection summaries / themes
- Additional seasonal stationery collections and scrapbook sticker packs
- Optional progressive web app (PWA) offline polish and install support

---

<div align="center">

<sub>End-to-end encrypted in your browser · Kept quietly for you</sub><br />
<sub>© 2026 Little Things, Kept Close. All rights reserved.</sub>

</div>
