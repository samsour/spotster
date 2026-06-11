import { useEffect, useMemo, useRef, useState } from "react";
import { songs, type Song } from "./songs";

// How many seconds of the song are unlocked at each attempt.
const STAGES = [2, 5, 10, 15, 22, 30];
const MAX_TIME = STAGES[STAGES.length - 1];

type Status = "playing" | "won" | "lost";
type Guess = { label: string; skipped: boolean };

function pickRandom(exclude?: Song): Song {
  if (songs.length === 1) return songs[0];
  let next = songs[Math.floor(Math.random() * songs.length)];
  while (exclude && next.url === exclude.url) {
    next = songs[Math.floor(Math.random() * songs.length)];
  }
  return next;
}

export default function App() {
  if (songs.length === 0) return <EmptyState />;

  const audioRef = useRef<HTMLAudioElement>(null);
  const [answer, setAnswer] = useState<Song>(() => pickRandom());
  const [attempt, setAttempt] = useState(0);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [status, setStatus] = useState<Status>("playing");
  const [input, setInput] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [score, setScore] = useState({ wins: 0, played: 0 });

  // Seconds revealed so far. When the round is over, reveal the whole 30s.
  const unlocked = status === "playing" ? STAGES[attempt] : MAX_TIME;

  const suggestions = useMemo(() => {
    const q = input.trim().toLowerCase();
    if (!q) return [];
    return songs
      .filter((s) => s.label.toLowerCase().includes(q))
      .slice(0, 6);
  }, [input]);

  // Reset audio whenever the answer changes.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setElapsed(0);
    setPlaying(false);
  }, [answer]);

  function play() {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    audio.play();
    setPlaying(true);
  }

  function onTimeUpdate() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.currentTime >= unlocked) {
      audio.pause();
      audio.currentTime = 0;
      setPlaying(false);
      setElapsed(0);
      return;
    }
    setElapsed(audio.currentTime);
  }

  function endRound(won: boolean) {
    setStatus(won ? "won" : "lost");
    setScore((s) => ({ wins: s.wins + (won ? 1 : 0), played: s.played + 1 }));
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      setPlaying(false);
      setElapsed(0);
    }
  }

  function submit(label: string) {
    if (status !== "playing") return;
    const correct = label.toLowerCase() === answer.label.toLowerCase();
    setInput("");
    if (correct) {
      setGuesses((g) => [...g, { label, skipped: false }]);
      endRound(true);
      return;
    }
    advance({ label, skipped: false });
  }

  function skip() {
    if (status !== "playing") return;
    advance({ label: "Skipped", skipped: true });
  }

  function advance(guess: Guess) {
    const nextGuesses = [...guesses, guess];
    setGuesses(nextGuesses);
    if (attempt + 1 >= STAGES.length) {
      endRound(false);
    } else {
      setAttempt(attempt + 1);
    }
  }

  function nextRound() {
    setAnswer(pickRandom(answer));
    setAttempt(0);
    setGuesses([]);
    setStatus("playing");
    setInput("");
  }

  return (
    <div className="app">
      <header>
        <h1>🎧 Spotster</h1>
        <p className="tagline">Guess the song. The clock is ticking.</p>
        <p className="score">
          {score.wins}/{score.played} correct
        </p>
      </header>

      <audio ref={audioRef} src={answer.url} onTimeUpdate={onTimeUpdate} preload="auto" />

      <div className="stage-pips">
        {STAGES.map((s, i) => (
          <span
            key={s}
            className={
              "pip" +
              (i < attempt || status !== "playing" ? " used" : "") +
              (i === attempt && status === "playing" ? " current" : "")
            }
          >
            {s}s
          </span>
        ))}
      </div>

      <div className="player">
        <div className="bar">
          <div
            className="bar-fill"
            style={{ width: `${(elapsed / MAX_TIME) * 100}%` }}
          />
          <div
            className="bar-unlock"
            style={{ width: `${(unlocked / MAX_TIME) * 100}%` }}
          />
        </div>
        <button className="play-btn" onClick={play} disabled={playing}>
          {playing ? "▶ Playing…" : `▶ Play ${unlocked}s`}
        </button>
      </div>

      {status === "playing" ? (
        <div className="guess-area">
          <div className="autocomplete">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && suggestions[0]) submit(suggestions[0].label);
              }}
              placeholder="Type a song or artist…"
              autoFocus
            />
            {suggestions.length > 0 && (
              <ul className="suggestions">
                {suggestions.map((s) => (
                  <li key={s.url} onClick={() => submit(s.label)}>
                    {s.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="actions">
            <button className="skip-btn" onClick={skip}>
              Skip (+{STAGES[Math.min(attempt + 1, STAGES.length - 1)] - STAGES[attempt]}s)
            </button>
          </div>
        </div>
      ) : (
        <div className={"result " + status}>
          <h2>{status === "won" ? "🎉 Nailed it!" : "😬 Out of tries"}</h2>
          <p className="answer">
            It was <strong>{answer.label}</strong>
          </p>
          <button className="next-btn" onClick={nextRound}>
            Next song →
          </button>
        </div>
      )}

      <ol className="guess-log">
        {guesses.map((g, i) => (
          <li key={i} className={g.skipped ? "skipped" : "wrong"}>
            {g.skipped ? "⏭ Skipped" : `✗ ${g.label}`}
          </li>
        ))}
      </ol>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="app empty">
      <h1>🎧 Spotster</h1>
      <p>No songs found yet.</p>
      <p>
        Drop some audio files into <code>src/songs/</code> and name them
        <br />
        <code>Artist - Title.mp3</code>, then restart the dev server.
      </p>
    </div>
  );
}
