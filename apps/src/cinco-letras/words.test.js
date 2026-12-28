import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allowedGuesses, isLetter, isWord, letterStatuses, normalize, pickWord, score, wordList } from "./words.js";

const palabras = JSON.parse(readFileSync(new URL("./palabras.json", import.meta.url), "utf8"));

for (const list of ["soluciones", "permitidas"]) {
  test(`palabras.json ${list} only has distinct 5-letter words`, () => {
    const words = palabras[list];
    assert.ok(Array.isArray(words));
    assert.deepEqual(words.filter((word) => !isWord(word)), []);
    assert.equal(wordList(words).length, words.length);
  });
}

test("palabras.json has at least one solution", () => {
  assert.ok(palabras.soluciones.length > 0);
});

test("allowedGuesses includes the solutions and the allowed words, without accents", () => {
  const allowed = allowedGuesses({ soluciones: ["árbol"], permitidas: ["gatos"] });
  assert.ok(allowed.has("arbol"));
  assert.ok(allowed.has("gatos"));
  assert.ok(!allowed.has("xxxxx"));
});

test("every solution in palabras.json can be guessed, even if it isn't in permitidas", () => {
  const allowed = allowedGuesses(palabras);
  assert.deepEqual(palabras.soluciones.filter((word) => !allowed.has(normalize(word))), []);
  assert.ok(allowedGuesses({ soluciones: ["perro"], permitidas: [] }).has("perro"));
});

test("normalize drops accents but keeps ñ", () => {
  assert.equal(normalize("Árbol"), "arbol");
  assert.equal(normalize("pingüe"), "pingue");
  assert.equal(normalize("SUEÑO"), "sueño");
});

test("isLetter accepts accented letters and ñ", () => {
  assert.ok(isLetter("á"));
  assert.ok(isLetter("Ñ"));
  assert.ok(!isLetter("Enter"));
  assert.ok(!isLetter("1"));
});

test("wordList skips wrong lengths and repeats", () => {
  assert.deepEqual(wordList(["árbol", "arbol", "sol", "perros", "perro"]), ["árbol", "perro"]);
});

test("score marks exact, misplaced and absent letters", () => {
  assert.deepEqual(score("ropas", "perro"), ["present", "present", "present", "absent", "absent"]);
  assert.deepEqual(score("perro", "perro"), ["correct", "correct", "correct", "correct", "correct"]);
});

test("score counts repeated letters only as many times as the answer has them", () => {
  // "perro" has two r: one exact, so only one more r can be misplaced.
  assert.deepEqual(score("error", "perro"), ["present", "present", "correct", "present", "absent"]);
  assert.deepEqual(score("errar", "perro"), ["present", "present", "correct", "absent", "absent"]);
});

test("letterStatuses keeps the best status per letter", () => {
  assert.deepEqual(letterStatuses(["ropas", "perro"], "perro"), {
    r: "correct",
    o: "correct",
    p: "correct",
    a: "absent",
    s: "absent",
    e: "correct",
  });
});

test("pickWord is the same for the same seed", () => {
  assert.equal(pickWord("abc12", palabras.soluciones), pickWord("abc12", palabras.soluciones));
});
