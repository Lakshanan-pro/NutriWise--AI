"use client";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  Utensils,
  ChartNoAxesCombined,
  Sparkles,
  Settings,
  Bell,
  ChevronRight,
  ChevronLeft,
  Plus,
  CalendarDays,
  Flame,
  Droplets,
  Minus,
  ArrowRight,
  X,
  Mic,
  Camera,
  ScanLine,
  Barcode,
  Heart,
  Check,
  Clock3,
  Beef,
  Wheat,
  Droplet,
  Leaf,
  BookOpen,
  Trash2,
  GlassWater,
  Sun,
  Sunrise,
  Moon,
  Apple,
  ChevronDown,
  UserRound,
} from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import {
  Food,
  foods,
  labels,
  keys,
  sum,
  suffix,
  round,
  parse,
  densityOf,
  portions,
  label,
  scale,
  MapN,
} from "../engine";
import {
  State,
  day,
  sample,
  empty,
  targets,
  meals,
  info,
  limit,
  categories,
} from "./data";
import { due } from "./reminders";
import Reports from "./reports";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const db = url
  ? createClient(url, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  : null;
const pages = [
  "Dashboard",
  "Food diary",
  "Analytics",
  "AI insights",
  "My foods",
  "Settings",
];
const icons = [
  LayoutDashboard,
  Utensils,
  ChartNoAxesCombined,
  Sparkles,
  BookOpen,
  Settings,
];
const macros = ["Protein", "Carbs", "Fat", "Fibre"];
const colors = ["#ed9061", "#9c84dd", "#efbc42", "#5ab990"];
const blank: Food = {
  name: "",
  unit: "basis",
  qty: 1,
  size: 100,
  n: {},
  source: "Manual",
};
export default function Home() {
  const [s, set] = useState<State>(empty),
    [date, D] = useState(""),
    [page, P] = useState(0),
    [modal, M] = useState(""),
    [msg, N] = useState(""),
    [session, S] = useState<any>(),
    [txt, T] = useState(""),
    [meal, L] = useState("Breakfast"),
    [draft, F] = useState<Food[]>([]),
    [custom, C] = useState(blank),
    [email, E] = useState(""),
    [password, W] = useState(""),
    [tab, A] = useState("Recent"),
    [edit, I] = useState(-1),
    [error, B] = useState("");
  const pending = useRef(Promise.resolve()),
    uid = session?.user.id;
  useEffect(() => {
    D(day());
    set(JSON.parse(localStorage.getItem("wise") || "null") || sample());
    navigator.serviceWorker?.register("/sw.js");
    let sub = db?.auth.onAuthStateChange((event, user) => {
      S(user);
      if (event === "PASSWORD_RECOVERY") M("New password");
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!modal) return;
    let close = (e: KeyboardEvent) => {
      if (e.key === "Escape") M("");
    };
    document.addEventListener("keydown", close);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", close);
      document.body.style.overflow = "";
    };
  }, [modal]);
  const [ready, R] = useState("");
  useEffect(() => {
    if (!uid) {
      R("");
      set(JSON.parse(localStorage.getItem("wise") || "null") || sample());
      return;
    }
    let active = true;
    R("");
    db!
      .from("journals")
      .select("data")
      .eq("id", uid)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) return B(error.message);
        set(data?.data || empty());
        W("");
        M((prev) => (prev === "New password" ? prev : ""));
        R(uid);
        if (!data) P(5);
      });
    return () => {
      active = false;
    };
  }, [uid]);
  function save(next: State) {
    set(next);
    if (!uid) {
      try {
        localStorage.setItem("wise", JSON.stringify(next));
      } catch {
        B("Browser storage full. Export your diary now.");
      }
    } else
      pending.current = pending.current.then(async () => {
        let { error } = await db!
          .from("journals")
          .upsert({ id: uid, data: next });
        B(error ? "Sync failed · " + error.message : "");
      });
  }
  const p = s.profile,
    t = targets(p),
    d = s.days[date] || { rows: [], water: 0 },
    n = sum(d.rows),
    dt = new Date(date + "T12:00"),
    today = day(),
    water =
      p.Water || (p.Special || p.Doctor || (p.Age && p.Age < 19) ? 0 : 2000);
  const change = (v: any) => save({ ...s, profile: { ...p, ...v } });
  const update = (v: any) =>
    save({ ...s, days: { ...s.days, [date]: { ...d, ...v } } });
  const history = Object.keys(s.days)
    .sort()
    .reverse()
    .flatMap((k) => s.days[k].rows);
  const unique = (a: Food[]) => {
    let seen = new Set<string>();
    return a.filter((f) => !seen.has(f.name) && seen.add(f.name));
  };
  const list = unique([...s.saved, ...history, ...foods]);
  const scores = new Map<string, number>();
  const currentMeal =
    meals[new Date().getHours() < 11 ? 0 : new Date().getHours() < 16 ? 1 : 2];
  for (const f of history)
    scores.set(
      f.name,
      (scores.get(f.name) || 0) +
        (f.meal === (modal ? meal : currentMeal) ? 2 : 1),
    );
  const frequent = unique(history).sort(
    (a, b) => scores.get(b.name)! - scores.get(a.name)!,
  );
  const suggested = unique([
    ...s.saved,
    ...[2, 3, 4, 0, 1].map((i) => foods[i]),
    ...frequent,
  ]);
  const open = (
    m = "Add food",
    l = meals[
      new Date().getHours() < 11 ? 0 : new Date().getHours() < 16 ? 1 : 2
    ],
  ) => {
    M(m);
    N("");
    T("");
    L(l);
    F([]);
    I(-1);
    C(blank);
    A("Recent");
  };
  function log(rows: Food[], l = meal) {
    if (rows.some((f) => !Number.isFinite(f.qty) || f.qty <= 0))
      return N("Check quantities");
    let rest = d.rows.filter((_, i) => i !== edit);
    update({
      rows: [...rest, ...rows.map((f) => ({ ...f, meal: l }))],
      done: false,
    });
    M("");
  }
  function favorite(f: Food) {
    save({
      ...s,
      saved: s.saved.some((g) => g.name === f.name)
        ? s.saved.filter((g) => g.name !== f.name)
        : [f, ...s.saved],
    });
  }
  function review(input: string) {
    const { rows, unknown } = parse(input, list, p);
    L(meals.find((l) => input.toLowerCase().includes(l.toLowerCase())) || meal);
    F([...draft, ...rows]);
    N(
      unknown.length
        ? "Unmatched · " +
            unknown.join(", ") +
            " — try database search or custom food."
        : "",
    );
    T(unknown.join(", "));
  }
  async function run(fn: () => Promise<any>) {
    N("Working…");
    try {
      let res = await fn();
      N(res?.error?.message || res || "");
    } catch (e: any) {
      N(e.message);
    }
  }
  async function api(body: any) {
    let r = await fetch("/api/assist", {
      method: "POST",
      headers: { Authorization: "Bearer " + session?.access_token },
      body: JSON.stringify(body),
    });
    let j = await r.json();
    if (!r.ok) throw Error(j.error);
    return j;
  }
  async function lookup(code: string) {
    let r = await fetch(
      "https://world.openfoodfacts.org/api/v2/product/" +
        encodeURIComponent(code.trim()) +
        ".json",
    );
    if (!r.ok) throw Error("Product unavailable. Try Label or Custom.");
    let { product: o } = await r.json(),
      n: MapN = {};
    [
      "energy-kcal",
      "proteins",
      "carbohydrates",
      "fat",
      "fiber",
      "sugars",
      "added-sugars",
      "saturated-fat",
      "trans-fat",
      "sodium",
      "cholesterol",
      "iron",
      "calcium",
      "magnesium",
      "potassium",
      "zinc",
      "phosphorus",
    ].forEach((k, i) => {
      let v = o.nutriments[k + "_100g"];
      if (typeof v === "number") n[keys[i]] = v * (i >= 9 ? 1000 : 1);
    });
    if (!Object.keys(n).length)
      throw Error("No nutrients available. Try Label.");
    C({
      ...blank,
      name: o.product_name,
      n,
      packet: +o.product_quantity || undefined,
      serving: +o.serving_quantity || undefined,
      liquid: o.product_quantity_unit === "ml",
      source: "Open Food Facts",
      notes: o.ingredients_text,
    });
    M("Review product");
  }
  async function interpret(input: { image?: string; description?: string }) {
    let j = await api({
      ...input,
      names: list.map((f) => f.name),
    });
    F([
      ...draft,
      ...j.flatMap((x: any) => {
        let food = list.find((f) => f.name === x.name);
        return food && x.grams > 0
          ? [
              {
                ...food,
                qty: x.grams / food.size,
                source: "AI portion · " + food.source,
              },
            ]
          : [];
      }),
    ]);
    if (!j.length) throw Error("No catalogue match. Try adding a custom food.");
    return "Check estimated portions and any missed dishes.";
  }
  async function scan(file: File, type: string) {
    let im = await createImageBitmap(file),
      canvas = document.createElement("canvas"),
      ratio = Math.min(
        1,
        (type === "Photo" ? 1200 : 2400) / Math.max(im.width, im.height),
      );
    canvas.width = im.width * ratio;
    canvas.height = im.height * ratio;
    let ctx = canvas.getContext("2d")!;
    if (type === "Label") ctx.filter = "grayscale(1) contrast(145%)";
    ctx.drawImage(im, 0, 0, canvas.width, canvas.height);
    if (type === "Barcode") {
      let { BrowserMultiFormatReader } = await import("@zxing/browser");
      let code;
      try {
        code = new BrowserMultiFormatReader()
          .decodeFromCanvas(canvas)
          .getText();
      } catch {
        throw Error("Try a clearer barcode or type its number.");
      }
      return lookup(code);
    }
    if (type === "Photo") {
      await interpret({ image: canvas.toDataURL("image/jpeg", 0.75) });
      if (uid && p.keepPhoto) {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", 0.75),
        );
        if (blob) {
          let { error } = await db!.storage
            .from("meal-photos")
            .upload(uid + "/latest.jpg", blob, { upsert: true });
          if (error)
            return "Portions are approximate. Private photo save failed.";
        }
      }
      return "Approximate matches only. Check portions and add any missed dishes.";
    }
    let w = await (
      await import("tesseract.js")
    ).createWorker("eng", 1, {
      workerPath: location.origin + "/ocr/worker.min.js",
      corePath: location.origin + "/ocr",
      langPath: location.origin + "/ocr",
    });
    try {
      let { data } = await w.recognize(
        canvas,
        { rotateAuto: true },
        { text: true, blocks: true },
      );
      let f = label(data.text);
      let lines =
        data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) => p.lines)) || [];
      f.uncertain = keys.filter(
        (key, i) =>
          f.n[key] != null &&
          (lines.some(
            (line) =>
              new RegExp("^(?:" + labels[i] + ")", "i").test(
                line.text.trim(),
              ) && line.words.some((word) => word.confidence < 85),
          ) ||
            !f.size ||
            (i < 9 && f.n[key] > f.size * (i === 0 ? 10 : 1))),
      );
      if (data.confidence < 40 || !Object.keys(f.n).length)
        throw Error(
          "Unreadable nutrition table. Try a clearer, straight-on photo.",
        );
      C(f);
      M("Review product");
      return (
        "OCR confidence " +
        data.confidence +
        "% · Check every value and column. Highlighted fields may be unreliable."
      );
    } finally {
      await w.terminate();
    }
  }
  const [clock, tick] = useState(() => new Date());
  useEffect(() => {
    let id = setInterval(() => tick(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  if (!date || (uid && ready !== uid))
    return <main>{error || "Loading NutriWise…"}</main>;
  const calories = Math.round(n.Calories || 0),
    goal = t.Calories,
    progress = (k: string) =>
      t[k] ? Math.min(100, (100 * (n[k] || 0)) / t[k]) : 0;
  const nav = (i: number) => {
    P(i);
    M("");
    window.scrollTo(0, 0);
  };
  const name = p.Name || session?.user.email?.split("@")[0] || "there";
  const safe =
    !p.Special &&
    !p.Allergies &&
    !p.Restrictions &&
    !p.Doctor &&
    !(p.Age && p.Age < 19);
  const tip =
    safe &&
    d.rows.every((f) => f.n.Fibre != null) &&
    t.Fibre &&
    n.Fibre != null &&
    n.Fibre < t.Fibre
      ? "Add a little more fibre"
      : "Explore your nutrient balance";
  const quick = (f: Food) => (
    <div className="row food" key={f.name}>
      {f.image ? <img src={"/" + f.image + ".jpg"} /> : <Apple />}
      <button
        className="grow left"
        onClick={() => {
          open();
          F([f]);
        }}
      >
        {f.name}
        <small>
          {round(f.qty)} {f.unit} ·{" "}
          {f.n.Calories != null ? round(f.n.Calories * f.qty) + " kcal" : "—"}
        </small>
      </button>
      <button
        aria-label={"Add " + f.name}
        className="round"
        onClick={() =>
          log(
            [f],
            modal
              ? meal
              : meals[
                  new Date().getHours() < 11
                    ? 0
                    : new Date().getHours() < 16
                      ? 1
                      : 2
                ],
          )
        }
      >
        <Plus />
      </button>
    </div>
  );
  const picker = (
    <div className="row picker">
      <button onClick={() => D(day(dt, -1))}>
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays />
        {today === date ? "Today, " : ""}
        {dt.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        })}
        <input
          aria-label="Date"
          type="date"
          value={date}
          max={today}
          onChange={(e) => e.target.value && D(e.target.value)}
        />
      </label>
      <button disabled={today === date} onClick={() => D(day(dt, 1))}>
        <ChevronRight />
      </button>
    </div>
  );
  const diary = (
    <section>
      <div className="row">
        <h2>Meal log</h2>
        <small>
          {meals.filter((l) => d.rows.some((f) => f.meal === l)).length} of 4
          meals logged
        </small>
      </div>
      {meals.map((l, i) => {
        let rows = d.rows.filter((f) => f.meal === l),
          Icon = [Sunrise, Sun, Moon, Apple][i];
        return (
          <div key={l} className="block">
            <div className="row">
              <Icon
                style={{
                  color: ["#e89f39", "#ee8456", "#9b82cc", "#5ca274"][i],
                }}
              />
              <b className="grow">{l}</b>
              {rows.length > 0 && (
                <small>
                  {sum(rows).Calories != null
                    ? round(sum(rows).Calories) + " kcal"
                    : "—"}
                </small>
              )}
              <button
                className="round"
                aria-label={"Add " + l}
                onClick={() => open("Add food", l)}
              >
                <Plus />
              </button>
            </div>
            {rows.map((f, j) => (
              <button
                className="row entry"
                key={j}
                onClick={() => {
                  open("Edit food", l);
                  I(d.rows.indexOf(f));
                  F([f]);
                }}
              >
                {f.image && <img src={"/" + f.image + ".jpg"} />}
                <span className="grow">
                  {f.name}
                  <small>
                    {round(f.qty)} {f.unit} · {round(f.qty * f.size)}{" "}
                    {f.liquid ? "ml" : "g"}
                  </small>
                </span>
                <ChevronRight />
              </button>
            ))}
            {page === 1 && (
              <button
                className="link"
                onClick={() => {
                  open("Add food", l);
                  A("Yesterday");
                }}
              >
                Copy previous meal
              </button>
            )}
          </div>
        );
      })}
      <label>
        <input
          type="checkbox"
          checked={!!d.done}
          onChange={(e) => update({ done: e.target.checked })}
        />{" "}
        All food for this day is logged
      </label>
    </section>
  );
  return (
    <>
      <aside>
        <div className="brand">
          <img src="/leaf.svg" />
          NutriWise <em>AI</em>
        </div>
        <nav>
          {pages.map((x, i) => {
            let Icon = icons[i];
            return (
              <button
                className={page === i ? "active" : ""}
                key={x}
                onClick={() => nav(i)}
              >
                <Icon />
                {x}
              </button>
            );
          })}
        </nav>
        <div className="grow" />
        {s.demo && (
          <div className="demo">
            Sample diary{" "}
            <button
              onClick={() => {
                if (confirm("Clear this sample diary and all local changes?")) {
                  save(empty());
                  nav(5);
                }
              }}
            >
              Start fresh
            </button>
          </div>
        )}
        <button className="profile row" onClick={() => open("Account")}>
          <strong>{name[0].toUpperCase()}</strong>
          <span className="grow">
            {name}
            <small>{uid ? "My account" : "Local profile"}</small>
          </span>
          <ChevronRight />
        </button>
      </aside>
      <main>
        <header className="row">
          <div className="brand mobile" onClick={() => open("Account")}>
            <img src="/leaf.svg" />
            NutriWise <em>AI</em>
          </div>
          <h3>{pages[page]}</h3>
          <div className="grow" />
          <button
            className="bell"
            aria-label="Notifications"
            onClick={() => open("Reminders")}
          >
            <Bell />
          </button>
          <button className="primary" onClick={() => open()}>
            <Plus /> Add food
          </button>
        </header>
        {s.demo && (
          <div className="mobileDemo">
            Sample diary ·{" "}
            <button
              onClick={() => {
                if (confirm("Clear local diary?")) {
                  save(empty());
                  nav(5);
                }
              }}
            >
              Start fresh
            </button>
          </div>
        )}
        {error && <p>{error}</p>}
        {due(s, clock, 60).map((m) => (
          <p key={m} className="notice">
            {m}
          </p>
        ))}
        <div className="row heading">
          <h1>
            {page === 0 ? "Hello, " + name + "!" : pages[page]}
            {page === 0 && " 👋"}
          </h1>
          {page < 2 && picker}
        </div>
        {page === 0 && (
          <>
            <div className="overview">
              <section>
                <div className="row">
                  <Flame color="#ef8752" />
                  <h2>Calories</h2>
                  <button
                    aria-label="Nutrients"
                    onClick={() => open("Nutrients")}
                  >
                    <ChevronRight />
                  </button>
                </div>
                <button className="ring" onClick={() => open("Nutrients")}>
                  <svg viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="53" />
                    <circle
                      cx="60"
                      cy="60"
                      r="53"
                      pathLength="100"
                      strokeDasharray={progress("Calories") + " 100"}
                    />
                  </svg>
                  <strong>
                    {n.Calories == null
                      ? "—"
                      : calories.toLocaleString("en-US")}
                  </strong>
                  <small>
                    {goal
                      ? "of " + goal.toLocaleString("en-US") + " kcal"
                      : "kcal logged"}
                  </small>
                </button>
                <center>
                  {goal && n.Calories != null ? (
                    <>
                      <b>{Math.abs(goal - calories)} kcal</b>{" "}
                      {goal >= calories ? "remaining" : "over target"}
                    </>
                  ) : (
                    <button onClick={() => nav(5)}>Set targets</button>
                  )}
                </center>
              </section>
              <section>
                <div className="row">
                  <h2>Macronutrients</h2>
                  <button className="link" onClick={() => open("Nutrients")}>
                    View all <ChevronRight />
                  </button>
                </div>
                {macros.map((k, i) => {
                  let Icon = [Beef, Wheat, Droplet, Leaf][i];
                  return (
                    <button
                      key={k}
                      className="macro row"
                      onClick={() => open("Nutrients")}
                    >
                      <span
                        style={{
                          background: colors[i] + "21",
                          color: colors[i],
                        }}
                      >
                        <Icon />
                      </span>
                      <div className="grow">
                        <div className="row">
                          <b className="grow">{k}</b>
                          <b>{n[k] == null ? "—" : Math.round(n[k])}g</b>
                          <small>{t[k] ? "/ " + t[k] + "g" : ""}</small>
                        </div>
                        <div className="track">
                          <div
                            style={{
                              width: progress(k) + "%",
                              background: colors[i],
                            }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </section>
              <section className="water">
                <div className="row">
                  <Droplets color="#428dd4" />
                  <h2>Water</h2>
                  <button onClick={() => nav(5)}>
                    <Settings size={17} />
                  </button>
                </div>
                <div className="amount">
                  <strong>{round(d.water / 1000)}</strong>{" "}
                  {water ? " / " + water / 1000 : ""} L
                </div>
                <small>
                  {water
                    ? Math.round((100 * d.water) / water) + "% of daily goal"
                    : "Water logged"}
                </small>
                <div className="row controls">
                  <button
                    disabled={!d.water}
                    onClick={() =>
                      update({ water: Math.max(0, d.water - 250) })
                    }
                  >
                    <Minus />
                  </button>
                  <b>250 ml</b>
                  <button onClick={() => update({ water: d.water + 250 })}>
                    <Plus />
                  </button>
                </div>
                <svg viewBox="0 0 300 80" preserveAspectRatio="none">
                  <path fill="#d9efff" d="M0 20 Q60 60 150 25T300 20V80H0" />
                  <path fill="#acdafa" d="M0 42 Q80 4 150 39 T300 30V80H0" />
                  <path fill="#83c5f4" d="M0 50 Q80 77 165 48 T300 52V80H0" />
                </svg>
              </section>
            </div>
            <div className="tip row">
              <span>
                <Sparkles />
              </span>
              <div className="grow">
                <b>Daily insight</b>
                <div>
                  {tip.startsWith("Add")
                    ? "You’ve logged " +
                      round(n.Fibre) +
                      "g of fibre. Half a cup of lentils adds about 8g."
                    : "Review your logged nutrients and see which foods contribute to your goals."}
                </div>
              </div>
              <button onClick={() => nav(3)}>
                View insights <ArrowRight />
              </button>
            </div>
          </>
        )}
        {page < 2 && (
          <div className="columns">
            {diary}
            <section>
              <div className="row">
                <h2>Quick add</h2>
                <button className="link" onClick={() => nav(4)}>
                  View all <ChevronRight />
                </button>
              </div>
              {(s.demo ? suggested : unique([...frequent, ...suggested]))
                .slice(0, 5)
                .map(quick)}
            </section>
          </div>
        )}
        {(page === 2 || page === 3) && (
          <Reports
            s={s}
            insights={page === 3}
            add={(f?: Food) => {
              open();
              if (f) F([f]);
            }}
            safe={safe}
          />
        )}
        {page === 4 && (
          <section>
            <div className="row">
              <h2>Saved & recent foods</h2>
              <button className="primary" onClick={() => open("Custom food")}>
                Create food
              </button>
            </div>
            <p>
              Use the heart when reviewing food to save favourites. Combine
              ingredients in Add food to save a recipe.
            </p>
            {list.map(quick)}
          </section>
        )}
        {page === 5 && (
          <section>
            <div className="row wrap">
              <h2>Personal profile</h2>
              <button className="link" onClick={() => open("Account")}>
                Account & data
              </button>
              <button className="link" onClick={() => open("Reminders")}>
                Reminders
              </button>
            </div>
            <p>
              Optional · Changes save automatically.{" "}
              {uid ? "Sync enabled." : "Stored on this browser."}
            </p>
            <div className="fields">
              {[
                "Name",
                "Age",
                "Height",
                "Weight",
                "Sex",
                "Activity",
                "Diet",
                "Allergies",
                "Restrictions",
                "Doctor",
                "Goal",
                "Confirmed deficiencies",
                "Language",
                "Budget",
                "Cuisine",
              ].map((k) => {
                let opts: any = {
                  Sex: ["Skip", "Female", "Male"],
                  Activity: ["1.2", "1.375", "1.55", "1.725"],
                  Diet: [
                    "No preference",
                    "Vegetarian",
                    "Vegan",
                    "Lactose intolerant",
                  ],
                  Goal: [
                    "Balanced diet",
                    "Protein",
                    "Fibre",
                    "General nutrition",
                    "Weight management",
                    "Professional plan",
                  ],
                  Language: ["English", "Tamil", "Tanglish"],
                };
                return (
                  <label key={k}>
                    {(
                      {
                        Height: "Height (cm)",
                        Weight: "Weight (kg)",
                        Activity: "Activity factor (sedentary to very active)",
                        Doctor: "Doctor’s restrictions",
                      } as any
                    )[k] || k}
                    {opts[k] ? (
                      <select
                        value={p[k] || ""}
                        onChange={(e) => change({ [k]: e.target.value })}
                      >
                        <option />
                        {opts[k].map((v: string) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type={
                          ["Age", "Height", "Weight"].includes(k)
                            ? "number"
                            : "text"
                        }
                        value={p[k] || ""}
                        onChange={(e) => change({ [k]: e.target.value })}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            <label>
              <input
                type="checkbox"
                checked={!!p.Special}
                onChange={(e) => change({ Special: e.target.checked })}
              />{" "}
              Pregnancy, breastfeeding, eating disorder or special medical diet
            </label>
            <h2>Daily targets</h2>
            <p>
              Under 19 or special circumstances? Use professional guidance only.
              General adult estimates use US DRIs and Mifflin–St Jeor with
              activity, 50% carbohydrate and 30% fat. Enter overrides below.
              Water starts at 2 L as an adjustable tracking goal.
            </p>
            <div className="fields">
              {[...keys, "Water", "cup", "bowl", "ladle", "glass"].map(
                (k, i) => (
                  <label key={k}>
                    {k} ({i >= keys.length ? "ml" : suffix(k)}){" "}
                    {limit(k) && "limit"}
                    <input
                      type="number"
                      min="0"
                      placeholder={String(
                        t[k] ||
                          (
                            {
                              Water: 2000,
                              cup: 240,
                              bowl: 300,
                              ladle: 60,
                              glass: 250,
                            } as any
                          )[k] ||
                          "",
                      )}
                      value={p[k] || ""}
                      onChange={(e) =>
                        change({ [k]: Math.max(0, +e.target.value) || "" })
                      }
                    />
                  </label>
                ),
              )}
            </div>
            {s.demo && (
              <button
                onClick={() => {
                  save(empty());
                }}
              >
                Clear sample diary & settings
              </button>
            )}
          </section>
        )}
      </main>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => e.target === e.currentTarget && M("")}
        >
          <section role="dialog" aria-modal="true">
            <div className="row">
              <h2>{modal}</h2>
              <button aria-label="Close" onClick={() => M("")}>
                <X />
              </button>
            </div>
            {msg && <p className="notice">{String(msg)}</p>}
            {modal === "Nutrients" && (
              <>
                <p>
                  Known subtotals only. — means unknown. * means some foods lack
                  values.
                </p>
                {keys.map((k) => (
                  <div className="row food" key={k}>
                    <b className="grow">{k}</b>
                    {n[k] == null
                      ? "—"
                      : round(n[k]) +
                        suffix(k) +
                        (d.rows.some((f) => f.n[k] == null) ? "*" : "")}{" "}
                    {t[k] &&
                      " / " + t[k] + suffix(k) + (limit(k) ? " limit" : "")}
                  </div>
                ))}
                <button className="primary" onClick={() => nav(5)}>
                  Edit targets
                </button>
              </>
            )}
            {["Add food", "Edit food"].includes(modal) && (
              <>
                <div className="tabs">
                  {meals.map((l) => (
                    <button
                      className={meal === l ? "active" : ""}
                      key={l}
                      onClick={() => L(l)}
                    >
                      {l}
                    </button>
                  ))}
                </div>
                <textarea
                  placeholder="I had three idlis with sambar…"
                  value={txt}
                  onChange={(e) => T(e.target.value)}
                />
                <div className="row wrap">
                  <button
                    className="primary"
                    disabled={!txt.trim()}
                    onClick={() => review(txt)}
                  >
                    Review
                  </button>
                  <button
                    onClick={() => {
                      let SR =
                        (window as any).SpeechRecognition ||
                        (window as any).webkitSpeechRecognition;
                      if (!SR) return N("Voice unavailable. Type above.");
                      let r = new SR();
                      r.lang = p.Language === "Tamil" ? "ta-IN" : "en-IN";
                      r.onresult = (e: any) => T(e.results[0][0].transcript);
                      r.onerror = () => N("Speech unavailable. Please type.");
                      r.start();
                    }}
                  >
                    <Mic /> Voice
                  </button>
                  {["Photo", "Label", "Barcode"].map((x, i) => {
                    let Icon = [Camera, ScanLine, Barcode][i];
                    return (
                      <label className="file" key={x}>
                        <Icon />
                        {x}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            let f = e.target.files?.[0];
                            if (f) run(() => scan(f, x));
                            e.target.value = "";
                          }}
                        />
                      </label>
                    );
                  })}
                </div>
                <p>
                  Photo and AI text send your input and food names to configured
                  AI. Label uses local OCR. Review estimates before logging.
                </p>
                {uid && (
                  <label>
                    <input
                      type="checkbox"
                      checked={!!p.keepPhoto}
                      onChange={(e) => change({ keepPhoto: e.target.checked })}
                    />
                    Keep latest successful meal photo privately in my account
                  </label>
                )}
                <div className="row wrap">
                  <button
                    className="link"
                    onClick={() => {
                      C({ ...blank, name: txt });
                      M("Custom food");
                    }}
                  >
                    + Custom food
                  </button>
                  <button
                    className="link"
                    onClick={() => run(() => lookup(txt))}
                  >
                    Look up barcode
                  </button>
                  <button
                    className="link"
                    onClick={() =>
                      run(async () => {
                        C(await api({ query: txt }));
                        M("Review product");
                      })
                    }
                  >
                    USDA search
                  </button>
                  <button
                    className="link"
                    disabled={!txt.trim()}
                    onClick={() => run(() => interpret({ description: txt }))}
                  >
                    <Sparkles /> AI text
                  </button>
                </div>
                {draft.map((f, i) => {
                  let portionsMap = portions(f, p);
                  return (
                    <div className="block" key={i}>
                      <div className="row">
                        <b className="grow">{f.name}</b>
                        <button
                          aria-label="Favourite"
                          onClick={() => favorite(f)}
                        >
                          <Heart
                            fill={
                              s.saved.some((x) => x.name === f.name)
                                ? "#278760"
                                : "none"
                            }
                          />
                        </button>
                        <button onClick={() => F(draft.filter((x) => x !== f))}>
                          <X />
                        </button>
                      </div>
                      <small>
                        {f.source} ·{" "}
                        {f.unit === "g" || f.unit === "ml"
                          ? "Entered"
                          : "Estimated"}{" "}
                        · {round(f.size * f.qty)} {f.liquid ? "ml" : "g"} ·{" "}
                        {f.n.Calories != null
                          ? round(f.n.Calories * f.qty) + " kcal"
                          : "Energy unknown"}
                      </small>
                      <div className="row">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={Math.round(f.qty * 10000) / 10000 || ""}
                          onChange={(e) =>
                            F(
                              draft.map((x) =>
                                x === f ? { ...x, qty: +e.target.value } : x,
                              ),
                            )
                          }
                        />
                        <select
                          value={f.unit}
                          onChange={(e) => {
                            let unit = e.target.value,
                              factor = portionsMap[unit];
                            F(
                              draft.map((x) =>
                                x === f
                                  ? {
                                      ...x,
                                      unit,
                                      density: densityOf(x),
                                      size: x.size * factor,
                                      qty: x.qty / factor,
                                      n: scale(x.n, factor),
                                      ...([
                                        "piece",
                                        "packet",
                                        "serving",
                                      ].includes(x.unit)
                                        ? { [x.unit]: x.size }
                                        : {}),
                                    }
                                  : x,
                              ),
                            );
                          }}
                        >
                          {Object.keys(portionsMap).map((v) => (
                            <option key={v}>{v}</option>
                          ))}
                        </select>
                      </div>
                      <details>
                        <summary>Nutrition & source</summary>
                        {Object.entries(f.n).map(([k, v]) => (
                          <p key={k}>
                            {k} · {round(v * f.qty)} {suffix(k)}
                          </p>
                        ))}
                        {f.notes}
                      </details>
                    </div>
                  );
                })}
                {draft.length > 0 && (
                  <div className="row wrap">
                    <button
                      className="primary"
                      disabled={draft.some((f) => !(f.qty > 0))}
                      onClick={() => log(draft)}
                    >
                      <Check /> {edit >= 0 ? "Update" : "Log"}{" "}
                      {meal.toLowerCase()}
                    </button>
                    <button
                      onClick={() => {
                        let name = prompt("Recipe name (whole batch)");
                        if (name) {
                          let n = sum(draft);
                          for (let k in n)
                            if (draft.some((f) => f.n[k] == null)) delete n[k];
                          save({
                            ...s,
                            saved: [
                              {
                                name,
                                n,
                                qty: 1,
                                unit: "batch",
                                size: draft.reduce(
                                  (a, f) => a + f.size * f.qty,
                                  0,
                                ),
                                source: "Recipe · shared nutrients",
                                notes: draft.map((f) => f.name).join(", "),
                              },
                              ...s.saved,
                            ],
                          });
                          N("Saved to My foods");
                        }
                      }}
                    >
                      Save recipe
                    </button>
                    {edit >= 0 && (
                      <button onClick={() => log([])}>
                        <Trash2 /> Delete
                      </button>
                    )}
                  </div>
                )}
                <div className="tabs wrap">
                  {[
                    "Recent",
                    "Frequent",
                    "Favourites",
                    "Yesterday",
                    "Browse",
                  ].map((x) => (
                    <button
                      key={x}
                      className={tab === x ? "active" : ""}
                      onClick={() => A(x)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {tab === "Yesterday" ? (
                  <>
                    {Object.keys(s.days)
                      .filter((k) => k < date)
                      .sort()
                      .reverse()
                      .map((k) => {
                        let rows = s.days[k].rows.filter(
                          (f) => f.meal === meal,
                        );
                        return rows.length ? (
                          <button
                            className="food row"
                            key={k}
                            onClick={() => F([...draft, ...rows])}
                          >
                            {k} · {rows.map((f) => f.name).join(", ")} <Plus />
                          </button>
                        ) : null;
                      })}
                  </>
                ) : (
                  (tab === "Favourites"
                    ? s.saved
                    : tab === "Frequent"
                      ? frequent
                      : tab === "Recent" && !txt
                        ? unique(history)
                        : list
                  )
                    .filter((f) =>
                      f.name.toLowerCase().includes(txt.toLowerCase()),
                    )
                    .map((f) => (
                      <button
                        className="row food"
                        key={f.name}
                        onClick={() => {
                          F([...draft, f]);
                          T("");
                        }}
                      >
                        {f.name}
                        <Plus />
                      </button>
                    ))
                )}
              </>
            )}
            {["Custom food", "Review product"].includes(modal) && (
              <>
                <p>
                  {custom.source} · Enter amounts for one reference quantity
                  (e.g. 100 for per 100 g). Leave unknown values blank.
                </p>
                {custom.ingredients && (
                  <p>Ingredients · {custom.ingredients}</p>
                )}
                {custom.allergens && <p>Allergens · {custom.allergens}</p>}
                {custom.servings && (
                  <p>Servings per pack · {custom.servings}</p>
                )}
                <input
                  placeholder="Product name"
                  value={custom.name || ""}
                  onChange={(e) => C({ ...custom, name: e.target.value })}
                />
                <label>
                  <input
                    type="checkbox"
                    checked={!!custom.liquid}
                    onChange={(e) => C({ ...custom, liquid: e.target.checked })}
                  />{" "}
                  Liquid (ml instead of g)
                </label>
                <div className="fields">
                  {["size", "packet", "serving", "piece", ...keys].map(
                    (k, i) => (
                      <label
                        className={
                          custom.uncertain?.includes(k) ||
                          (k === "size" && !custom.size)
                            ? "warn"
                            : ""
                        }
                        key={k}
                      >
                        {i < 4
                          ? ["Reference", "Packet", "Serving", "Piece"][i] +
                            " " +
                            (custom.liquid ? "ml" : "g")
                          : k + " " + suffix(k)}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={
                            i < 4
                              ? (custom as any)[k] || ""
                              : (custom.n[k] ?? "")
                          }
                          onChange={(e) => {
                            let n = { ...custom.n };
                            if (e.target.value)
                              n[k] = Math.max(0, +e.target.value);
                            else delete n[k];
                            C(
                              i < 4
                                ? { ...custom, [k]: +e.target.value }
                                : { ...custom, n },
                            );
                          }}
                        />
                      </label>
                    ),
                  )}
                </div>
                {custom.notes && <textarea readOnly value={custom.notes} />}
                <h2>How much did you eat?</h2>
                <div className="tabs wrap">
                  {Object.entries(portions(custom, p)).flatMap(([k, v]) =>
                    (k === "packet"
                      ? [0.25, 0.5, 1]
                      : k === "serving"
                        ? [1, 2]
                        : [1]
                    ).map((q) => (
                      <button
                        key={k + q}
                        className={v * q === custom.qty ? "active" : ""}
                        onClick={() => C({ ...custom, qty: v * q })}
                      >
                        {q} {k}
                      </button>
                    )),
                  )}
                </div>
                <label>
                  Consumed ({custom.liquid ? "ml" : "g"})
                  <input
                    type="number"
                    value={round(custom.qty * custom.size) || ""}
                    onChange={(e) =>
                      C({ ...custom, qty: +e.target.value / custom.size })
                    }
                  />
                </label>
                <button
                  className="primary"
                  disabled={
                    !custom.name ||
                    !(custom.size > 0 && custom.qty > 0) ||
                    !Number.isFinite(custom.qty) ||
                    !Object.keys(custom.n).length
                  }
                  onClick={() => {
                    save({
                      ...s,
                      saved: [
                        custom,
                        ...s.saved.filter((f) => f.name !== custom.name),
                      ],
                    });
                    F([...draft, custom]);
                    M("Add food");
                    N("");
                    T("");
                  }}
                >
                  Save & review
                </button>
              </>
            )}
            {modal === "Account" && (
              <>
                <p>
                  {uid
                    ? session.user.email
                    : "Local data stays on this device. Signing in opens a separate diary."}
                </p>
                <a
                  download="nutriwise.json"
                  href={
                    "data:application/json;charset=utf-8," +
                    encodeURIComponent(JSON.stringify(s))
                  }
                >
                  Export personal data
                </a>
                {uid && (
                  <div className="row food">
                    <button
                      onClick={() =>
                        run(async () => {
                          let { data, error } = await db!.storage
                            .from("meal-photos")
                            .download(uid + "/latest.jpg");
                          if (error || !data) return "No photo available";
                          let a = document.createElement("a");
                          a.href = URL.createObjectURL(data);
                          a.download = "meal.jpg";
                          a.click();
                          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
                        })
                      }
                    >
                      Download last photo
                    </button>
                    <button
                      onClick={() =>
                        run(async () => {
                          let { error } = await db!.storage
                            .from("meal-photos")
                            .remove([uid + "/latest.jpg"]);
                          if (error) throw error;
                          return "Photo cleared";
                        })
                      }
                    >
                      Clear photo
                    </button>
                  </div>
                )}
                {!db && <p>Cloud sign-in requires Supabase configuration.</p>}
                {db && !uid && (
                  <>
                    <input
                      placeholder="Email"
                      type="email"
                      onChange={(e) => E(e.target.value)}
                    />
                    <input
                      placeholder="Password"
                      type="password"
                      onChange={(e) => W(e.target.value)}
                    />
                    <div className="row wrap">
                      {["Sign in", "Register", "Reset password", "Google"].map(
                        (v, i) => (
                          <button
                            key={v}
                            className="primary"
                            onClick={() =>
                              run(async () => {
                                let a = db.auth,
                                  r =
                                    i === 0
                                      ? await a.signInWithPassword({
                                          email,
                                          password,
                                        })
                                      : i === 1
                                        ? await a.signUp({ email, password })
                                        : i === 2
                                          ? await a.resetPasswordForEmail(
                                              email,
                                              { redirectTo: location.origin },
                                            )
                                          : await a.signInWithOAuth({
                                              provider: "google",
                                            });
                                if (r.error) throw r.error;
                                if (!i) M("");
                                return "Check your email to continue.";
                              })
                            }
                          >
                            {v}
                          </button>
                        ),
                      )}
                    </div>
                  </>
                )}
                {uid && (
                  <button
                    onClick={async () => {
                      await db?.auth.signOut();
                      location.reload();
                    }}
                  >
                    Sign out
                  </button>
                )}
                <button
                  className="food row"
                  onClick={() => {
                    if (confirm("Permanently delete this diary and account?"))
                      run(async () => {
                        if (uid) {
                          await api({ remove: true });
                          await db?.auth.signOut();
                        } else
                          localStorage.setItem("wise", JSON.stringify(empty()));
                        location.reload();
                      });
                  }}
                >
                  Delete {uid ? "account" : "local data"}
                </button>
              </>
            )}
            {modal === "New password" && (
              <>
                <input type="password" onChange={(e) => W(e.target.value)} />
                <button
                  onClick={() =>
                    run(async () => {
                      let r = await db!.auth.updateUser({ password });
                      if (r.error) throw r.error;
                      M("");
                    })
                  }
                >
                  Set password
                </button>
              </>
            )}
            {modal === "Reminders" && (
              <>
                <p>
                  Weekly on Mondays, monthly on day one. Times use your current
                  time zone. Quiet hours suppress delivery.
                </p>
                {[...categories, "Quiet start", "Quiet end"].map((k) => (
                  <label key={k} className="row food">
                    {categories.includes(k) && (
                      <input
                        type="checkbox"
                        checked={!!p[k]}
                        onChange={(e) => change({ [k]: e.target.checked })}
                      />
                    )}
                    {k}
                    <input
                      type="time"
                      value={p[k + "Time"] || "18:00"}
                      onChange={(e) => change({ [k + "Time"]: e.target.value })}
                    />
                  </label>
                ))}
                <button
                  className="primary"
                  onClick={() =>
                    run(async () => {
                      if (
                        !uid ||
                        !process.env.NEXT_PUBLIC_VAPID ||
                        !("PushManager" in window)
                      )
                        throw Error("Push unavailable. In-app reminders only.");
                      if (
                        (await Notification.requestPermission()) !== "granted"
                      )
                        throw Error(
                          "Notifications blocked. Check browser settings.",
                        );
                      let r = await navigator.serviceWorker.ready,
                        sub = await r.pushManager.subscribe({
                          userVisibleOnly: true,
                          applicationServerKey: process.env.NEXT_PUBLIC_VAPID,
                        });
                      change({
                        push: sub.toJSON(),
                        zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                      });
                      return "Device registered. Requires active server scheduler.";
                    })
                  }
                >
                  Enable push
                </button>
                <button onClick={() => change({ push: null })}>
                  Disable push
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
