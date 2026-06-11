# 🎧 Spotster

A "guess the song" game. It plays a track from the start and gives you 6 tries —
each skip or wrong guess unlocks more of the song (2s → 5s → 10s → 15s → 22s → 30s).
Guess the title via the autocomplete box before you run out of tries.

## Setup

```bash
npm install
```

Add your music to `src/songs/` named `Artist - Title.mp3` (see
[src/songs/README.md](src/songs/README.md)), then:

```bash
npm run dev
```

Open the printed URL in your browser.

## How it works

- Songs are loaded automatically from `src/songs/` at build time.
- The answer for each round is the filename, parsed into artist + title.
- Autocomplete suggestions come from your own song list, so you can only guess
  songs that exist.

## Build for production

```bash
npm run build && npm run preview
```
