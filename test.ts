import test from "node:test";
import assert from "node:assert/strict";
import { label, parse, sum, foods } from "./engine";
test("packet", () => {
  let f = label(
    "Biscuits\nNet wt 50 g\nPer 100 g\nEnergy 450 kcal\nProtein 8 g\nSugar 20 g\nSodium 12%",
  );
  assert.deepEqual(sum([{ ...f, qty: (f.packet! * 0.5) / f.size }]), {
    Calories: 112.5,
    Protein: 2,
    Sugar: 5,
  });
});
test("meal", () =>
  assert.deepEqual(
    parse("I ate three idlis with sambar", foods, {}).rows.map((f) => f.qty),
    [3, 1],
  ));
test("missing", () => {
  assert.equal(sum([foods[3]]).Fibre, 0);
  assert.equal(sum([foods[3]]).Sodium, undefined);
});
import { targets, empty, day } from "./app/data";
import { due } from "./app/reminders";
test("serving metadata and conversions", () => {
  const f = label(
    "Crackers\nIngredients: wheat\nContains: milk\nNutrition Facts\nServing size: 2 pieces (30 g)\nServings per container: 3\nPer serving\nEnergy 418.4 kJ\nSodium 0.1 g\nCalcium 12 %",
  );
  assert.equal(f.piece, 15);
  assert.equal(f.packet, 90);
  assert.equal(f.size, 30);
  assert.equal(f.allergens, "milk");
  assert.equal(Math.round(f.n.Calories), 100);
  assert.equal(f.n.Sodium, 100);
  assert.equal(f.n.Calcium, undefined);
});
test("guarded targets", () => {
  assert.equal(targets({ Age: 12, Weight: 60 }).Protein, undefined);
  assert.equal(
    targets({ Age: 32, Special: true, Weight: 60 }).Protein,
    undefined,
  );
  assert.equal(targets({ Age: 32, Weight: 60 }).Protein, 48);
});
test("quiet hours cross midnight", () => {
  let s = empty();
  s.profile = {
    Meal: true,
    MealTime: "23:00",
    "Quiet startTime": "22:00",
    "Quiet endTime": "07:00",
  };
  assert.deepEqual(due(s, new Date(2026, 1, 1, 23, 10)), []);
});
test("half packet", () =>
  assert.equal(
    parse("I ate half a packet of biscuits", foods, {}).rows[0].qty,
    0.5,
  ));
test("custom volumes keep food-specific density", () => {
  let r = parse("one cup of rice and one cup of sambar", foods, { cup: 300 });
  assert.deepEqual(
    r.rows.map((f) => f.size),
    [197.5, 287.5],
  );
  assert.equal(sum(r.rows).Calories, ((205 + 145) * 300) / 240);
});
