import { randomFromSeed } from "../shared/random.js";

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;

// Accents and dieresis don't count (árbol = arbol, pingüe = pingue), but ñ is a
// letter of its own.
export function normalize(text) {
  return text
    .toLowerCase()
    .replaceAll("ñ", "\0")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replaceAll("\0", "ñ");
}

const WORD_PATTERN = new RegExp(`^[a-zñ]{${WORD_LENGTH}}$`);

export const isWord = (text) => WORD_PATTERN.test(normalize(text));

export const isLetter = (key) => key.length === 1 && /^[a-zñ]$/.test(normalize(key));

// The list as written in palabras.json (with its accents, to show the answer),
// without the entries that aren't 5 letters and without repeats.
export function wordList(words) {
  const seen = new Set();
  return words.filter((word) => {
    const key = normalize(word);
    if (!isWord(word) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// What can be typed as a guess: the allowed words plus the solutions, so a
// solution doesn't need to be listed twice.
export const allowedGuesses = ({ soluciones, permitidas }) => new Set([...soluciones, ...permitidas].map(normalize));

export const pickWord = (seed, words) => words[Math.floor(randomFromSeed(seed)() * words.length)];

// Per letter of the guess: "correct" (right place), "present" (elsewhere in the
// word) or "absent". A letter is marked present only as many times as it is
// left in the answer after the exact matches.
export function score(guess, answer) {
  const result = Array(guess.length).fill("absent");
  const left = new Map();
  for (let i = 0; i < guess.length; i++) {
    if (guess[i] === answer[i]) result[i] = "correct";
    else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
  }
  for (let i = 0; i < guess.length; i++) {
    if (result[i] === "correct" || !left.get(guess[i])) continue;
    result[i] = "present";
    left.set(guess[i], left.get(guess[i]) - 1);
  }
  return result;
}

const RANK = { absent: 0, present: 1, correct: 2 };

// The best status each letter has reached so far, for the keyboard.
export function letterStatuses(guesses, answer) {
  const statuses = {};
  for (const guess of guesses) {
    score(guess, answer).forEach((status, i) => {
      const letter = guess[i];
      if (!(letter in statuses) || RANK[status] > RANK[statuses[letter]]) statuses[letter] = status;
    });
  }
  return statuses;
}
