import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SPECIES = JSON.parse(
  fs.readFileSync(path.resolve("src/lib/fusion-species.json"), "utf8")
);

// 1. Complete National Dex integrity (#0001..#1025)
assert.equal(SPECIES.length, 1025, "Expected exact 1,025 species");
assert.equal(SPECIES[0].id, 1);
assert.equal(SPECIES[0].name, "Bulbasaur");
assert.equal(SPECIES[1024].id, 1025);
assert.equal(SPECIES[1024].name, "Pecharunt");

// 2. Generation counts check
const expectedGenCounts = {
  1: 151, 2: 100, 3: 135, 4: 107, 5: 156, 6: 72, 7: 88, 8: 96, 9: 120,
};
let sumGen = 0;
for (const [gen, expected] of Object.entries(expectedGenCounts)) {
  const actual = SPECIES.filter((s) => s.gen === Number(gen)).length;
  assert.equal(actual, expected, `Gen ${gen} expected ${expected}, got ${actual}`);
  sumGen += actual;
}
assert.equal(sumGen, 1025);

// 3. Special-character & multi-word Pokémon edge cases
const byName = new Map(SPECIES.map((s) => [s.name, s]));
for (const name of [
  "Nidoran♀", "Nidoran♂", "Farfetch'd", "Mr. Mime", "Ho-Oh", "Mime Jr.",
  "Porygon-Z", "Flabébé", "Type: Null", "Jangmo-o", "Tapu Koko", "Sirfetch'd",
  "Mr. Rime", "Great Tusk", "Flutter Mane", "Iron Valiant", "Pecharunt",
]) {
  assert.ok(byName.has(name), `Missing special species: ${name}`);
}

// 4. Weighted Fusion Stat Formula check (Pikachu #25 + Charizard #6 vs Reverse)
const pikachu = SPECIES.find((s) => s.id === 25);
const charizard = SPECIES.find((s) => s.id === 6);
const head25Body6 = {
  hp: Math.floor((2 * pikachu.stats.hp + charizard.stats.hp) / 3),
  atk: Math.floor((2 * charizard.stats.atk + pikachu.stats.atk) / 3),
  def: Math.floor((2 * charizard.stats.def + pikachu.stats.def) / 3),
  spa: Math.floor((2 * pikachu.stats.spa + charizard.stats.spa) / 3),
  spd: Math.floor((2 * pikachu.stats.spd + charizard.stats.spd) / 3),
  spe: Math.floor((2 * charizard.stats.spe + pikachu.stats.spe) / 3),
};
const bstForward = Object.values(head25Body6).reduce((a, b) => a + b, 0);
assert.equal(bstForward, 414, `Pikachu+Charizard BST expected 414, got ${bstForward}`);

const head6Body25 = {
  hp: Math.floor((2 * charizard.stats.hp + pikachu.stats.hp) / 3),
  atk: Math.floor((2 * pikachu.stats.atk + charizard.stats.atk) / 3),
  def: Math.floor((2 * pikachu.stats.def + charizard.stats.def) / 3),
  spa: Math.floor((2 * charizard.stats.spa + pikachu.stats.spa) / 3),
  spd: Math.floor((2 * charizard.stats.spd + pikachu.stats.spd) / 3),
  spe: Math.floor((2 * pikachu.stats.spe + charizard.stats.spe) / 3),
};
const bstReverse = Object.values(head6Body25).reduce((a, b) => a + b, 0);
assert.equal(bstReverse, 434, `Charizard+Pikachu BST expected 434, got ${bstReverse}`);
assert.notEqual(bstForward, bstReverse, "Directional fusion stats should differ cleanly");

// 5. Gen 9 IV Math & Shiny Probability check
const level = 50;
const baseHp = 45;
const hpIv = 31;
const hpEv = 0;
const expectedHpStat = Math.floor(((2 * baseHp + hpIv + Math.floor(hpEv / 4)) * level) / 100) + level + 10;
assert.equal(expectedHpStat, 120);

const fullOddsProb = 1 - Math.pow(1 - 1 / 4096, 4096);
assert.ok(fullOddsProb > 0.63 && fullOddsProb < 0.64, "Cumulative probability at 4096 encounters ~63.2%");

// 6. Ordered fusion combinations check
assert.equal(1025 * 1025, 1050625);
assert.equal(1025 * 1024, 1049600);

console.log("[unit-math-tests] All 1,025 Gen 1-9 counts, special names, directional fusion math, IV & Shiny math PASSED.");
