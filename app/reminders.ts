import { State, day, categories, targets, limit } from "./data";
import { sum } from "../engine";
export function due(s: State, now: Date, windowMinutes = 15) {
  let p = s.profile,
    d = s.days[day(now)],
    n = sum(d?.rows || []),
    t = targets(p);
  let minutes = (x: string) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3));
  let m = now.getHours() * 60 + now.getMinutes(),
    a = minutes(p["Quiet startTime"] || "18:00"),
    b = minutes(p["Quiet endTime"] || "18:00");
  if (a < b ? m >= a && m < b : m >= a || m < b) return [];
  return categories.flatMap((k) => {
    let diff = m - minutes(p[k + "Time"] || "18:00");
    if (
      !p[k] ||
      diff < 0 ||
      diff >= windowMinutes ||
      (k === "Weekly" && now.getDay() !== 1) ||
      (k === "Monthly" && now.getDate() !== 1)
    )
      return [];
    if (k === "Meal") return d?.done ? [] : ["Review today’s meal log."];
    if (k === "Hydration") return ["Check your water log."];
    if (k === "Nutrients") {
      let key = ["Protein", "Fibre", "Sodium"].find(
        (x) =>
          t[x] &&
          n[x] != null &&
          d.rows.every((f) => f.n[x] != null) &&
          (limit(x) ? n[x] > t[x] : n[x] < t[x]),
      );
      return key
        ? [
            key +
              " is " +
              (limit(key) ? "above the limit" : "below target") +
              " in your log. Review your entries.",
          ]
        : [];
    }
    return [k + " nutrition report ready to review."];
  });
}
