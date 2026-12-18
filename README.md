# Sukhan (سُخن)

An offline-first **Urdu (Rekhta / Adabi) & English** fluency mobile web prototype featuring a live bilingual wallpaper & lock-screen mirror, progressive learning path, Gen-Z & Roman-Urdu slang decoder, customizable card styles, and local privacy controls.

## Features

- **Home (Live Mirror):** Wallpaper & Lock Screen views, device size presets, safe-zone overlays, live canvas readability analysis with one-tap contrast fix, pinning, and horizontal snap-scroll browsing.
- **Learn:** 6-level progressive Urdu-English path with progress rings, audio pronunciation (`SpeechSynthesis` with fallback), self-rated *Speak It* practice, 3-question mini quizzes, Spaced Review queue, and a 50+ entry **Slang & Gen-Z** module with an automatic **Decode this message** highlighter.
- **Studio:** Search & filter across Vocabulary, Shers/Couplets, Quotes, Idioms, Slang, and My Items; add/edit personal items; 1-tap Collections; drag-and-drop queue ordering; Smart Rotation repeat guardrails; and full-screen *Preview all* playback.
- **Design:** 50+ card, bubble, and text-layout templates, 5 content layouts, 6 card entrance animations, custom style builder, and built-in/customizable wallpapers with drag-to-reposition and local photo import.
- **Settings & Privacy:** Dark & Light themes, 5 accent palettes, Urdu/English font scaling, high-contrast & reduce-motion toggles, 3-step onboarding, JSON backup export, and local data reset.

## Project Structure

```text
├── .github/workflows/deploy.yml   # GitHub Pages auto-deploy workflow
├── index.html                     # Entry HTML with Google Fonts (Noto Nastaliq Urdu, Plus Jakarta Sans)
├── public/                        # Static assets
└── src/
    ├── components/                # UI tabs, cards, sheets, and onboarding
    ├── data/                      # Separated content arrays (vocab, quotes, idioms, slang, lessons, styles, wallpapers)
    ├── types/                     # TypeScript interfaces
    ├── utils/                     # Canvas wallpaper contrast & readability analyzer
    ├── App.tsx                    # Main app state & navigation
    └── index.css                  # Tailwind CSS v4 tokens & animations
```

## Adding New Content

- **In the App:** Open **Studio → Add my own**, choose a type (**Vocabulary**, **Sher**, **Quote**, or **Slang**), and save.
- **In Source Data:** Add entries to the separated arrays in `src/data/`:
  - `vocabData.ts` (`type: 'vocabulary'`)
  - `quotesData.ts` (`type: 'couplet' | 'quote'`)
  - `idiomsData.ts` (`type: 'idiom'`)
  - `slangData.ts` (slang, abbreviations, and Roman-Urdu)
  - `lessonsData.ts` (Levels 1–6)

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```
