export type MapN = Record<string, number>;
export type Food = {
  density?: number;
  name: string;
  n: MapN;
  source: string;
  size: number;
  unit: string;
  qty: number;
  image?: number;
  meal?: string;
  packet?: number;
  serving?: number;
  notes?: string;
  liquid?: boolean;
  piece?: number;
  category?: string;
  uncertain?: string[];
  servings?: number;
  ingredients?: string;
  allergens?: string;
};
export const keys =
  "Calories Protein Carbs Fat Fibre Sugar AddedSugar Saturated Trans Sodium Cholesterol Iron Calcium Magnesium Potassium Zinc Phosphorus A B1 B2 B3 B6 B9 B12 C D E K".split(
    " ",
  );
export const suffix = (k: string) =>
  k === "Calories"
    ? "kcal"
    : keys.indexOf(k) < 9
      ? "g"
      : ["A", "B9", "B12", "D", "K"].includes(k)
        ? "µg"
        : "mg";
export const round = (x: number) => Math.round(x * 100) / 100;
export function scale(n: MapN, x: number) {
  return Object.fromEntries(Object.entries(n).map(([k, v]) => [k, v * x]));
}
export function sum(rows: Food[]) {
  let out: MapN = {};
  for (let r of rows)
    for (let [k, v] of Object.entries(r.n)) out[k] = (out[k] ?? 0) + v * r.qty;
  return out;
}
export const foods: Food[] = [
  ["Berry oatmeal", 280, "bowl", 386, 14, 62, 10, 9, 151767],
  ["Grilled chicken bowl", 360, "bowl", 548, 44, 59, 15, 7, 154606],
  ["Banana", 118, "piece", 105, 1.3, 27, 0.4, 3.1, 157177],
  ["Boiled egg", 50, "piece", 78, 6.3, 0.6, 5.3, 0, 158272],
  ["Milk", 250, "glass", 152, 8, 12, 8, 0, 155058],
  ["Chicken curry", 200, "cup", 294, 24, 9, 18, 2, 160490],
  ["Green salad", 160, "bowl", 110, 4, 14, 5, 5, 151262],
  ["Rice", 158, "cup", 205, 4.3, 45, 0.4, 0.6],
  ["Idli", 40, "piece", 58, 2, 12, 0.3, 0.6],
  ["Sambar", 230, "cup", 145, 6, 22, 4, 5],
  ["Rasam", 235, "cup", 55, 2, 9, 1, 2],
  ["Dal", 210, "cup", 220, 13, 32, 5, 10],
  ["Dosa", 90, "piece", 168, 4, 27, 5, 2],
  ["Chapati", 40, "piece", 120, 4, 21, 3, 3],
  ["Curd", 245, "cup", 149, 8.5, 11, 8, 0],
  ["Biscuits", 50, "packet", 235, 3, 34, 9, 1],
  ["Lentils", 198, "cup", 230, 18, 40, 0.8, 15.6],
  ["Apple", 182, "piece", 95, 0.5, 25, 0.3, 4.4],
  ["Paneer", 100, "serving", 265, 18, 2, 21, 0],
  ["Almonds", 28, "handful", 164, 6, 6, 14, 3.5],
  ["Coffee", 240, "cup", 2, 0.3, 0, 0, 0],
  ["Orange", 131, "piece", 62, 1, 15, 0.2, 3],
].map(
  ([name, size, unit, Calories, Protein, Carbs, Fat, Fibre, image]: any) => ({
    name,
    size,
    unit,
    qty: 1,
    n: {
      Calories,
      Protein,
      Carbs,
      Fat,
      Fibre,
      ...(
        {
          Lentils: { Iron: 6.6, Calcium: 38 },
          Milk: { Calcium: 280, B12: 1.1 },
          Banana: { Potassium: 422, C: 10 },
          Orange: { C: 70 },
          "Boiled egg": { B12: 0.55, D: 1.1, Iron: 0.6 },
        } as any
      )[name],
    },
    image,
    source: "Typical portion estimate",
    liquid: ["Milk", "Coffee"].includes(name),
    category: ["Banana", "Apple", "Orange"].includes(name)
      ? "Fruit"
      : unit === "cup"
        ? "Cup dishes"
        : unit === "packet"
          ? "Packaged"
          : "Other",
  }),
);
export function densityOf(f: Food) {
  let ml: MapN = { cup: 240, glass: 250, ladle: 60, bowl: 300, ml: f.size };
  return (
    f.density ?? (ml[f.unit] ? f.size / ml[f.unit] : f.liquid ? 1 : undefined)
  );
}
export function portions(f: Food, p: MapN) {
  let o: MapN = { [f.unit]: 1, [f.liquid ? "ml" : "g"]: 1 / f.size };
  let density = densityOf(f);
  if (density) {
    for (let [k, v] of Object.entries({
      cup: p.cup || 240,
      bowl: p.bowl || 300,
      glass: p.glass || 250,
      ladle: p.ladle || 60,
      bottle: 500,
    }))
      o[k] = (v * density) / f.size;
    o.ml = density / f.size;
  }
  for (let k of ["packet", "serving", "piece"] as const)
    if (f[k]) o[k] = f[k]! / f.size;
  return o;
}
export function parse(text: string, list: Food[], p: MapN) {
  let unknown: string[] = [];
  let parts = text
    .toLowerCase()
    .replace(/இரண்டு/g, "2")
    .replace(/மூன்று/g, "3")
    .replace(/ஒரு/g, "1")
    .replace(/half a(n)? /g, "half ")
    .replace(/(\d)(g|ml)\b/g, "$1 $2")
    .replace(
      /\b(half|one|two|three|[0-9.]+) (small|large|medium) /g,
      (_, q, u) =>
        String(
          (Number(q) ||
            ({ half: 0.5, one: 1, two: 2, three: 3 } as any)[q] ||
            1) * ({ small: 0.75, medium: 1, large: 1.5 } as any)[u],
        ) + " ",
    )
    .replace(/one and a half/g, "1.5")
    .replace(/இட்லி/g, "idli")
    .replace(/சாம்பார்/g, "sambar")
    .replace(/முட்டை/g, "egg")
    .replace(/சாதம்|sadam|saadham/g, "rice")
    .replace(
      /\b(a|an|one|oru|ஒரு|two|rendu|இரண்டு|three|moonu|மூன்று|four|half|quarter|small|medium|large)\b/g,
      (x) =>
        String(
          (
            {
              two: 2,
              rendu: 2,
              three: 3,
              moonu: 3,
              four: 4,
              half: 0.5,
              quarter: 0.25,
              small: 0.75,
              large: 1.5,
            } as any
          )[x] || 1,
        ),
    )
    .split(/,|\band\b|\bwith\b|\+/);
  let rows = parts.flatMap((s) => {
    if (!s.trim()) return [];
    let f =
      [...list]
        .sort((a, b) => b.name.length - a.name.length)
        .find((x) => s.includes(x.name.toLowerCase())) ||
      foods.find(
        (x) =>
          ["Boiled egg", "Berry oatmeal", "Green salad"].includes(x.name) &&
          s.includes(x.name.split(" ").pop()!.toLowerCase()),
      );
    if (!f) {
      unknown.push(s);
      return [];
    }
    let u =
      s.match(
        /\b(cup|glass|bowl|ladle|piece|packet|serving|bottle|ml|g|handful)(?:s|es)?\b/,
      )?.[1] || f.unit;
    let factor = portions(f, p)[u];
    if (!factor) {
      unknown.push(s);
      return [];
    }
    let qty = Number(s.match(/\d+(?:\.\d+)?/)?.[0] || 1);
    return [
      {
        ...f,
        density: densityOf(f),
        unit: u,
        qty,
        size: f.size * factor,
        n: scale(f.n, factor),
        ...(["piece", "packet", "serving"].includes(f.unit)
          ? { [f.unit]: f.size }
          : {}),
      },
    ];
  });
  return { rows, unknown };
}
export const labels = [
  "energy|calories",
  "protein",
  "(?:total )?carbohydrates?|carbs",
  "(?:total )?fat",
  "(?:dietary )?fi[br]{2}e?|fiber",
  "(?:total )?sugars?",
  "added sugars?",
  "saturated fat",
  "trans fat",
  ...keys.slice(9).map((k) => (k.length <= 3 ? "vitamin " + k : k)),
];
export function label(t: string): Food {
  let n: MapN = {},
    num = (r: RegExp) => Number(t.match(r)?.[1]) || undefined;
  let packet = num(
      /net\s*(?:wt\.?|weight|quantity|contents?)\s*:?\s*([\d.]+)\s*(?:g|ml)/i,
    ),
    serving = num(/serving size[^\n]*?([\d.]+)\s*(?:g|ml)/i);
  let servings = num(
    /servings? per (?:container|pack(?:et|age)?)\s*:?\s*([\d.]+)/i,
  );
  if (!packet && servings && serving) packet = servings * serving;
  let count = num(/serving size.*?(\d+)\s*(?:pieces?|biscuits?)/i);
  let piece = count && serving ? serving / count : undefined;
  let ingredients = t.match(/ingredients?[: ]+([^\n]+)/i)?.[1],
    allergens = t.match(/(?:allergens?|contains)[: ]+([^\n]+)/i)?.[1];
  let table = t.slice(
    Math.max(
      0,
      t.search(/nutrition(?:al)? (?:facts|information)|per\s*100\s*(g|ml)/i),
    ),
  );
  let basis = table
    .match(/per\s*(100\s*(?:g|ml)|serving|packet)/i)?.[1]
    .toLowerCase();
  let size = basis?.startsWith("100")
    ? 100
    : basis === "serving"
      ? serving
      : basis === "packet"
        ? packet
        : 0;
  for (let line of table.split("\n")) {
    if (/^\s*(?:%|rda|daily value)/i.test(line)) continue;
    line = line
      .replace(/^\s*[-•]\s*/, "")
      .replace(/\s*\|\s*/g, " ")
      .replace(/kcal\s*\/\s*kj/i, "kcal");
    if (/^(ingredients|allergen)/i.test(line.trim())) break;
    labels.forEach((l, i) => {
      let m = line
        .trim()
        .match(
          new RegExp(
            "^(?:" +
              l +
              ")\\b[ :()\\-]*(kcal|kj|mg|mcg|µg|g)?[ :()]*([0-9]+(?:[.,][0-9]+)?)\\s*(kcal|kj|mcg|mg|µg|g|%)?",
            "i",
          ),
        );
      if (
        !m ||
        m[3] === "%" ||
        /^(?:[0-9.]*\s*%)/.test(line.trim().slice(m[0].length))
      )
        return;
      let k = keys[i],
        u = (m[3] || m[1] || suffix(k)).toLowerCase(),
        v = Number(m[2].replace(",", "."));
      let units: MapN = {
        g: 1,
        mg: 0.001,
        mcg: 0.000001,
        µg: 0.000001,
        kcal: 1,
        kj: 1 / 4.184,
      };
      if ((i === 0) !== ["kj", "kcal"].includes(u) || !Number.isFinite(v))
        return;
      if (n[k] == null) n[k] = (v * units[u]) / units[suffix(k)];
    });
  }
  return {
    name: t.split("\n")[0].slice(0, 60),
    size: size || 0,
    packet,
    serving,
    servings,
    piece,
    ingredients,
    allergens,
    unit: "basis",
    liquid: /100\s*ml|\d\s*ml/i.test(t),
    qty: 1,
    n,
    notes: t,
    source: "Label OCR · verify values",
  };
}
