import { foods, Food, MapN } from "../engine";
export const meals = ["Breakfast", "Lunch", "Dinner", "Snacks"];
export const day = (d = new Date(), offset = 0) => {
  let date = new Date(d);
  date.setDate(date.getDate() + offset);
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
};
export type RecordDay = { rows: Food[]; water: number; done?: boolean };
export type State = {
  profile: Record<string, any>;
  days: Record<string, RecordDay>;
  saved: Food[];
  demo?: boolean;
};
export const empty = (): State => ({ profile: {}, days: {}, saved: [] });
export function sample() {
  let s = empty();
  s.demo = true;
  s.profile = {
    Name: "Alex",
    Calories: 2100,
    Protein: 110,
    Carbs: 260,
    Fat: 70,
    Fibre: 30,
    Water: 2000,
  };
  for (let i = 0; i < 7; i++)
    s.days[day(new Date(), -i)] = {
      water: 1250,
      rows: [0, 1, 2, ...(i ? [5, 7] : [])].map((j, h) => ({
        ...foods[j],
        qty: [1, 1.25, 1, 1, 1][h] * (i ? 1 + Math.sin(i) * 0.2 : 1),
        meal: meals[[0, 1, 3, 2, 2][h]],
      })),
    };
  return s;
}
export function targets(p: any) {
  let t: MapN = {};
  if (p.Age >= 19 && !p.Special && !p.Doctor) {
    let w = +p.Weight,
      h = +p.Height,
      a = +p.Age,
      m = p.Sex === "Male";
    if (w > 0) t.Protein = Math.round(0.8 * w);
    if (p.Sex && p.Sex !== "Skip") {
      Object.assign(t, {
        Iron: m || a > 50 ? 8 : 18,
        Calcium: a > 70 || (!m && a > 50) ? 1200 : 1000,
        B12: 2.4,
        C: m ? 90 : 75,
        D: a > 70 ? 20 : 15,
        Fibre: m ? (a > 50 ? 30 : 38) : a > 50 ? 21 : 25,
        Sodium: 2300,
      });
      if (w && h && p.Activity) {
        let c = Math.round(
          (10 * w + 6.25 * h - 5 * a + (m ? 5 : -161)) * Number(p.Activity),
        );
        if (c > 0)
          Object.assign(t, {
            Calories: c,
            Fat: Math.round((c * 0.3) / 9),
            Carbs: Math.round((c * 0.5) / 4),
            AddedSugar: Math.round((c * 0.1) / 4),
            Saturated: Math.round((c * 0.1) / 9),
          });
      }
    }
  }
  for (let k of Object.keys(p)) if (+p[k] > 0) t[k] = +p[k];
  return t;
}
export const info: Record<string, [string, string]> = {
  Protein: [
    "Protein supports muscle maintenance and tissue repair. Consistently low intake can contribute to weakness and slower recovery.",
    "Lentils",
  ],
  Fibre: [
    "Fibre supports digestion. Too little over time can contribute to constipation. Increase gradually with fluids.",
    "Apple",
  ],
  Iron: [
    "Iron helps carry oxygen. Sustained inadequate intake can contribute to iron-deficiency anaemia.",
    "Lentils",
  ],
  Calcium: [
    "Calcium supports bones and teeth. Prolonged low intake can weaken bones.",
    "Milk",
  ],
  B12: [
    "Vitamin B12 supports nerves and blood cells. Deficiency can cause anaemia and nerve problems.",
    "Boiled egg",
  ],
  C: [
    "Vitamin C supports collagen and iron absorption. Severe prolonged deficiency can cause scurvy.",
    "Orange",
  ],
  D: [
    "Vitamin D supports calcium absorption. Deficiency can affect bones and muscles.",
    "Boiled egg",
  ],
  AddedSugar: [
    "Frequent high added sugar intake can contribute to tooth decay. Try replacing one sweet drink with water.",
    "",
  ],
  Sodium: [
    "Consistently high sodium can raise blood pressure. Compare labels and try herbs for flavour.",
    "",
  ],
  Saturated: [
    "Excess saturated fat can raise LDL cholesterol. Gradually replace some saturated fat with unsaturated oils.",
    "",
  ],
};
export const limit = (k: string) =>
  ["AddedSugar", "Sodium", "Saturated"].includes(k);
export const categories = [
  "Meal",
  "Hydration",
  "Nutrients",
  "Weekly",
  "Monthly",
];
