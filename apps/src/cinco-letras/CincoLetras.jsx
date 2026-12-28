import { useEffect, useRef, useState } from "react";
import { BackspaceIcon } from "@heroicons/react/24/outline";
import { Layout } from "../shared/Layout";
import { MAX_GUESSES, WORD_LENGTH, allowedGuesses, isLetter, letterStatuses, normalize, pickWord, score, wordList } from "./words";
import { createSeed, resolveSeed, syncUrl } from "./seed";
import palabras from "./palabras.json";

const WORDS = wordList(palabras.soluciones);
const ALLOWED = allowedGuesses(palabras);

const BUTTON = "rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-hover";
const PRIMARY_BUTTON = "rounded-lg bg-primary px-4 py-2 text-sm font-medium text-background hover:opacity-90";

// Same colors as Candado: mint for the right place, amber for elsewhere.
const STATUS_CLASS = {
  correct: "border-primary bg-primary text-background",
  present: "border-amber-300 bg-amber-300 text-background",
  absent: "border-surface-hover bg-surface-hover text-muted",
};

const KEY_ROWS = [[..."qwertyuiop"], [..."asdfghjklñ"], ["enter", ..."zxcvbnm", "backspace"]];

function Tile({ letter = "", status }) {
  const className = status ? STATUS_CLASS[status] : letter ? "border-muted" : "border-border";
  return (
    <span
      className={`flex size-12 items-center justify-center rounded-lg border-2 text-2xl font-semibold uppercase sm:size-14 ${className}`}
    >
      {letter}
    </span>
  );
}

function Board({ guesses, current, answer }) {
  const rows = Array.from({ length: MAX_GUESSES }, (_, i) => {
    if (i < guesses.length) return { letters: [...guesses[i]], statuses: score(guesses[i], answer) };
    if (i === guesses.length) return { letters: [...current], statuses: [] };
    return { letters: [], statuses: [] };
  });
  return (
    <div className="flex flex-col items-center gap-1.5">
      {rows.map((row, i) => (
        <div key={i} className="flex gap-1.5">
          {Array.from({ length: WORD_LENGTH }, (_, j) => (
            <Tile key={j} letter={row.letters[j]} status={row.statuses[j]} />
          ))}
        </div>
      ))}
    </div>
  );
}

function Keyboard({ statuses, onKey }) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-1.5">
      {KEY_ROWS.map((row, i) => (
        <div key={i} className="flex gap-1">
          {row.map((key) => {
            const wide = key.length > 1;
            const status = statuses[key];
            return (
              <button
                key={key}
                type="button"
                // Keeps the focus off the keys, so Enter on the physical keyboard
                // doesn't also press the last key clicked.
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => onKey(key)}
                aria-label={key === "enter" ? "Enviar" : key === "backspace" ? "Borrar" : key}
                className={`flex h-12 items-center justify-center rounded-md text-sm font-semibold uppercase sm:h-14 ${
                  wide ? "flex-[1.5] px-1 text-xs" : "flex-1"
                } ${status ? STATUS_CLASS[status] : "bg-surface hover:bg-surface-hover"}`}
              >
                {key === "enter" ? "Enviar" : key === "backspace" ? <BackspaceIcon className="size-6" /> : key}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// The play area for one word; mount it with a `key` per seed so the guesses
// start over with each new word.
function Game({ word, onNewGame }) {
  const answer = normalize(word);
  const [guesses, setGuesses] = useState([]);
  const [current, setCurrent] = useState("");
  const [message, setMessage] = useState(null);

  const solved = guesses.at(-1) === answer;
  const over = solved || guesses.length === MAX_GUESSES;

  const press = (key) => {
    if (over) return;
    if (key === "enter") {
      if (current.length < WORD_LENGTH) return setMessage("Faltan letras.");
      if (!ALLOWED.has(current)) return setMessage("No está en la lista de palabras.");
      setGuesses((previous) => [...previous, current]);
      setCurrent("");
    } else if (key === "backspace") {
      setCurrent((previous) => previous.slice(0, -1));
    } else {
      setCurrent((previous) => (previous + normalize(key)).slice(0, WORD_LENGTH));
    }
    setMessage(null);
  };

  // The latest `press` sees the current state; the listener is added once.
  const latestPress = useRef(press);
  useEffect(() => {
    latestPress.current = press;
  });

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = event.key === "Enter" ? "enter" : event.key === "Backspace" ? "backspace" : event.key;
      if (key !== "enter" && key !== "backspace" && !isLetter(key)) return;
      event.preventDefault();
      latestPress.current(key);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <Board guesses={guesses} current={current} answer={answer} />

      <div className="flex min-h-10 items-center justify-center gap-4 text-sm">
        {over ? (
          <>
            <p>
              {solved ? (
                `¡Bien! En ${guesses.length} ${guesses.length === 1 ? "intento" : "intentos"}.`
              ) : (
                <>
                  Era <span className="font-semibold uppercase">{word}</span>.
                </>
              )}
            </p>
            <button onClick={onNewGame} className={PRIMARY_BUTTON}>
              Otra palabra
            </button>
          </>
        ) : (
          message && <p className="text-amber-300">{message}</p>
        )}
      </div>

      <Keyboard statuses={letterStatuses(guesses, answer)} onKey={press} />
    </div>
  );
}

export function CincoLetras() {
  const [seed, setSeed] = useState(resolveSeed);
  const word = pickWord(seed, WORDS);

  useEffect(() => syncUrl(seed), [seed]);

  // A new seed that lands on a different word, as long as there is another one.
  const newGame = () => {
    let next = createSeed();
    while (WORDS.length > 1 && pickWord(next, WORDS) === word) next = createSeed();
    setSeed(next);
  };

  return (
    <Layout title="Cinco letras" subtitle={`Adiviná la palabra en ${MAX_GUESSES} intentos`}>
      <Game key={seed} word={word} onNewGame={newGame} />

      <div className="mt-10 flex flex-col items-center">
        <button onClick={newGame} className={BUTTON}>
          Nueva palabra
        </button>
        <p className="mt-3 text-xs text-muted">seed: {seed}</p>
      </div>
    </Layout>
  );
}
