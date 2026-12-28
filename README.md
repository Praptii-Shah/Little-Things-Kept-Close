<div align="center">

<img src="docs/logo.svg" width="96" alt="Little Things, Kept Close logo" />

# little things, kept close

**Two quiet jars for the year you are living.**

A privacy-first memory-jar keepsake and digital scrapbook with client-side end-to-end encryption.<br />
Collect moments of gratitude and reflection, seal letters to your future self, and revisit them in a quiet year-end ritual.

[**Visit the app →**](https://little-things-kept-close.vercel.app)

![React](https://img.shields.io/badge/React-19-26211c?style=flat-square&logo=react&logoColor=e7c97e)
![TypeScript](https://img.shields.io/badge/TypeScript-7-26211c?style=flat-square&logo=typescript&logoColor=e7c97e)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-26211c?style=flat-square&logo=tailwindcss&logoColor=e7c97e)
![Vite](https://img.shields.io/badge/Vite-8-26211c?style=flat-square&logo=vite&logoColor=e7c97e)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-26211c?style=flat-square&logo=firebase&logoColor=e7c97e)
![E2EE](https://img.shields.io/badge/E2EE-AES--256--GCM-6c7f67?style=flat-square)

</div>

## Philosophy

> Some moments deserve to be celebrated. Some deserve to be understood.

Little Things, Kept Close is designed to feel like warm sunlit stationery rather than a feed. There are no likes, streaks, or algorithmic nudges, only two glass jars waiting on a quiet shelf, encrypted on your device before a single word leaves your hands.

## Highlights

### 🫙 Two Interactive Memory Jars
- **Gratitude Jar:** small joys, quiet kindnesses, and light worth holding onto.
- **Reflection Jar:** challenges, honest moments, and lessons carried forward.
- Glass jars with cork animations, gentle sounds, and particles that respond to mouse and touch.
- A daily gentle pick limit, so revisiting stays unhurried.

### 📖 Digital Scrapbook and PDF Export
- Write freely or from prompts, with paper tones, typography, and page frames.
- Add photos, washi tape, stickers, extra sheets, and drawings.
- Export covers and full scrapbooks as high-resolution A4 PDFs.

### 🌗 Four Animated Atmospheres

| Atmosphere | Mode | Mood |
|---|---|---|
| Warm Ivory | Light | Sunlit parchment and honey gold |
| Candlelight | Dark | Warm amber glow after dusk |
| Botanical Sage | Light | Quiet eucalyptus and morning mist |
| Midnight Twilight | Dark | Deep night sky with twinkling stars |

### ✨ 365 Daily Quotes
A quote or reflection for every day of the year: literary excerpts with authors, and original quiet reflections.

### 💌 Letter to Future Me
Seal letters until a date you choose. The optional Google Calendar reminder uses a generic title, never your own words.

### 🕯️ And More
- **Year-End Ritual:** revisit your keepsakes when December arrives.
- **My Firsts:** capture small milestones.
- **Live Preview:** try it with sample entries, no sign-up needed.

## Privacy and Encryption

Your memories are encrypted in the browser before syncing.

- **Key derivation:** PBKDF2-SHA256 with 310,000 iterations (Web Crypto API).
- **Encryption:** AES-256-GCM with a random master key, wrapped by your passphrase and by a recovery key.
- **Passphrases:** new or changed ones need at least 12 characters.
- **Isolation:** Firestore rules limit each user to their own data.

Keep your recovery key safe. If you lose both it and your passphrase, your entries cannot be recovered.

## Tech Stack

| Layer | Technology |
|---|---|
| UI | React 19, TypeScript, Vite 8 |
| Styling and motion | Tailwind CSS 4, Framer Motion, View Transitions API |
| Icons | Lucide React |
| Cryptography | Web Crypto API |
| Auth and storage | Firebase Authentication, Cloud Firestore |
| Export | jsPDF, HTML5 Canvas |
| Local server | Express |

## Project Structure

```text
├── public/           # Static assets
├── src/
│   ├── components/   # Jars, header, modals, scrapbook tools
│   ├── data/         # Quotes and preview data
│   ├── lib/          # Encryption, Firebase, PDF, sound
│   ├── pages/        # App screens
│   └── types/        # Shared TypeScript types
├── firestore.rules   # Security rules
├── server.ts         # Local server
└── vite.config.ts
```

## Getting Started

You need Node.js 22+ and a Firebase project with Authentication and Firestore enabled. Put your own project's settings in `firebase-applet-config.json`.

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Start the local server |
| `npm run build` | Build into `dist/` |
| `npm run preview` | Preview the build |
| `npm run lint` | Check types |

## Future Improvements

- **NLP-powered year in review:** an optional summary of your year, with highlights, recurring themes, and things to reflect on.
- **Easier recall:** search your memories by meaning or theme.
- **Privacy first:** these features will be strictly opt-in, and you will be told what leaves your device before it does.
- More stationery, stickers, and installable offline support.

<div align="center">

*End-to-end encrypted in your browser · Kept quietly for you*

© 2026 Little Things, Kept Close. All rights reserved.

</div>
