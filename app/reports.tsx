import { useState } from "react";
import { State, targets, day, info, limit } from "./data";
import { Food, foods, keys, sum, suffix, round } from "../engine";
export default function Reports({
  s,
  insights,
  add,
  safe,
}: {
  s: State;
  insights: boolean;
  add: (f?: Food) => void;
  safe: boolean;
}) {
  let [range, R] = useState("Last seven days"),
    [from, F] = useState(day(new Date(), -6)),
    [to, T] = useState(day()),
    [k, K] = useState("Calories"),
    [hover, H] = useState("");
  let now = new Date(),
    m = now.getMonth(),
    y = now.getFullYear(),
    t = targets(s.profile);
  let dates: Record<string, string[]> = {
    Today: [day(), day()],
    Yesterday: [day(now, -1), day(now, -1)],
    "Last seven days": [day(now, -6), day()],
    "Current week": [day(now, -((now.getDay() + 6) % 7)), day()],
    "Current month": [day(new Date(y, m, 1)), day()],
    "Previous month": [day(new Date(y, m - 1, 1)), day(new Date(y, m, 0))],
    "Current year": [day(new Date(y, 0, 1)), day()],
    Custom: [from, to],
  };
  let [a, b] = dates[range],
    days = Object.keys(s.days)
      .filter((x) => x >= a && x <= b && s.days[x].rows.length)
      .sort(),
    rows = days.flatMap((x) => s.days[x].rows);
  let data = (ds: string[], key: string) =>
    ds.flatMap((x) => {
      let d = s.days[x],
        v = sum(d.rows)[key];
      return v == null
        ? []
        : [{ x, v, full: d.done && d.rows.every((f) => f.n[key] != null) }];
    });
  let chart = data(days, k),
    max = Math.max(...chart.map((c) => c.v), 1),
    avg = (c: typeof chart) =>
      c.length ? round(c.reduce((v, j) => v + j.v, 0) / c.length) : null;
  let count = Math.round((Date.parse(b) - Date.parse(a)) / 86400000) + 1;
  let prev = Object.keys(s.days).filter(
      (x) => x < a && x >= day(new Date(a + "T12:00"), -count),
    ),
    before = avg(data(prev, k).filter((c) => c.full)),
    complete = chart.filter((c) => c.full);
  function freq(arr: string[]) {
    return (
      [...new Set(arr)]
        .map((x) => [x, arr.filter((r) => r === x).length] as const)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([v, n]) => v + " × " + n)
        .join(" · ") || "No records"
    );
  }
  return (
    <section>
      <h2>
        {insights ? "Understand Your Eating Patterns" : "Nutrition trends"}
      </h2>
      <select value={range} onChange={(e) => R(e.target.value)}>
        {Object.keys(dates).map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      {range === "Custom" && (
        <div className="row">
          <input
            type="date"
            value={from}
            max={to}
            onChange={(e) => F(e.target.value)}
          />
          <input
            type="date"
            value={to}
            min={from}
            max={day()}
            onChange={(e) => T(e.target.value)}
          />
        </div>
      )}
      <p>
        {a} – {b} · {days.length} logged days ·{" "}
        {Math.max(0, count - days.length)} missing. Missing days are excluded.
      </p>
      {!insights ? (
        <>
          <select value={k} onChange={(e) => K(e.target.value)}>
            {keys.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
          <h1>
            {avg(chart) ?? "—"} {suffix(k)}
          </h1>
          Average known intake · {chart.length} days with data, including
          partial logs
          <div className="chart">
            {chart.map((c) => {
              let text = c.x + " · " + round(c.v) + " " + suffix(k);
              return (
                <button
                  key={c.x}
                  title={text}
                  onMouseEnter={() => H(text)}
                  onClick={() => H(text)}
                  style={{ height: Math.max(1, (c.v / max) * 100) + "%" }}
                />
              );
            })}
          </div>
          <p>{hover || "Select a bar for details"}</p>
          <p>
            {complete.length >= 3 &&
            before != null &&
            data(prev, k).filter((c) => c.full).length >= 3
              ? "Complete-day average " +
                avg(complete) +
                " vs " +
                before +
                " " +
                suffix(k) +
                " in the preceding " +
                count +
                " days."
              : "Insufficient complete records for a reliable comparison."}{" "}
            {t[k]
              ? complete.filter((c) => (limit(k) ? c.v <= t[k] : c.v >= t[k]))
                  .length +
                " of " +
                complete.length +
                " complete days met target."
              : ""}
          </p>
          <h2>Frequent foods</h2>
          <p>{freq(rows.map((r) => r.name))}</p>
          <b>Packaged</b>
          <p>
            {freq(
              rows
                .filter((r) => r.packet || r.unit === "packet")
                .map((r) => r.name),
            )}
          </p>
          <b>
            Variety · {new Set(rows.map((r) => r.name)).size} distinct foods
          </b>
          <p>{freq(rows.map((r) => r.category || "Unclassified"))}</p>
        </>
      ) : (
        <>
          <h2>What happens if I continue eating like this?</h2>
          <p>
            Only days marked complete with values for every food count toward
            patterns. Estimates cannot diagnose deficiency or predict illness.
            Varying vegetables, grains and protein sources can broaden nutrient
            coverage. For persistent concerns or symptoms, consult a clinician.
          </p>
          {s.profile["Confirmed deficiencies"] && (
            <p>
              Reported confirmed conditions ·{" "}
              {s.profile["Confirmed deficiencies"]}. Follow your clinician’s
              care plan.
            </p>
          )}
          {Object.entries(info).map(([key, [why, name]]) => {
            let all = data(days, key),
              c = all.filter((r) => r.full),
              low = c.filter((r) => (limit(key) ? r.v > t[key] : r.v < t[key])),
              f = foods.find((r) => r.name === name),
              u = suffix(key),
              one = count === 1;
            let allowed =
              safe &&
              f &&
              (!["Milk", "Boiled egg"].includes(name) ||
                !["Vegan", "Lactose intolerant", "Vegetarian"].includes(
                  s.profile.Diet,
                ));
            return (
              <div className="block" key={key}>
                <h2>
                  {key.length < 4 && key !== "Fat" ? "Vitamin " : ""}
                  {key} · {avg(one ? all : c) ?? "—"} {u}{" "}
                  {one ? "logged" : "daily average"}
                </h2>
                <p>
                  {t[key]
                    ? "Daily " +
                      (limit(key) ? "limit " : "target ") +
                      t[key] +
                      u +
                      " · " +
                      (c.length === 0
                        ? "Insufficient complete data"
                        : low.length >= 14 && low.length / c.length >= 0.7
                          ? "Sustained pattern — consider a professional review"
                          : low.length >= 3 && low.length / c.length >= 0.6
                            ? "Recurring pattern"
                            : low.length === 1
                              ? "One day outside target"
                              : "No clear recurring pattern") +
                      " · " +
                      low.length +
                      "/" +
                      c.length +
                      " complete days " +
                      (limit(key) ? "above limit" : "below target")
                    : "Set a target in Settings"}
                  {one && c.length && t[key] && !limit(key)
                    ? " · " +
                      round(Math.max(0, t[key] - c[0].v)) +
                      u +
                      " remaining"
                    : ""}
                </p>
                {why}
                {allowed && f && (
                  <p>
                    Option · 1 {f.unit} of {name} provides about {f.n[key]} {u}.
                    Check suitability and allergens.
                  </p>
                )}
                <div>
                  <button
                    className="link"
                    onClick={() => add(allowed ? f : undefined)}
                  >
                    + Add food
                  </button>
                </div>
              </div>
            );
          })}
          <p>
            References ·{" "}
            <a href="https://ods.od.nih.gov/factsheets/list-all/">
              NIH nutrient fact sheets
            </a>{" "}
            ·{" "}
            <a href="https://www.who.int/news-room/fact-sheets/detail/healthy-diet">
              WHO healthy diet
            </a>
          </p>
        </>
      )}
    </section>
  );
}
