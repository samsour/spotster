// Loads every audio file you drop into src/songs/ at build time.
// Filename convention:  "Artist - Title.mp3"  ->  artist + title.
// (If there's no " - " separator, the whole filename becomes the title.)

export type Song = {
  /** Full label used for answers + autocomplete, e.g. "Daft Punk - Get Lucky". */
  label: string;
  title: string;
  artist: string;
  /** Bundled URL Vite produces for the audio file. */
  url: string;
};

const modules = import.meta.glob("./songs/*.{mp3,ogg,wav,m4a,flac}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

function fileNameToSong(path: string, url: string): Song {
  const file = path.split("/").pop() ?? path;
  const base = file.replace(/\.[^.]+$/, ""); // strip extension
  const sep = base.indexOf(" - ");
  if (sep !== -1) {
    const artist = base.slice(0, sep).trim();
    const title = base.slice(sep + 3).trim();
    return { label: `${artist} — ${title}`, title, artist, url };
  }
  return { label: base.trim(), title: base.trim(), artist: "", url };
}

export const songs: Song[] = Object.entries(modules)
  .map(([path, url]) => fileNameToSong(path, url))
  .sort((a, b) => a.label.localeCompare(b.label));
