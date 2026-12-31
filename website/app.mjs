import { f1, compareCost, decisionView, exportReview } from "./engine.mjs";
const $ = (id) => document.getElementById(id),
  fmt = (n) =>
    new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(n);
const setups = {
    "single-baseline": "Single baseline",
    "single-todo-ledger": "Todo ledger",
    "heartbeat-proactive": "Optional heartbeat",
    "heartbeat-auto-60m": "Heartbeat 60m",
    "heartbeat-auto-30m": "Heartbeat 30m",
    "hier-union-query": "Hierarchical union",
    "hier-majority-vote": "Majority replay",
    "hier-unanimous-vote": "Unanimous replay",
  },
  models = {
    "gpt-54": "GPT-5.4",
    "gpt-53-codex": "GPT-5.3-Codex",
    "llama-33-70b-instruct": "Llama 3.3 70B",
    "mistral-large-3-675b-instruct-2512": "Mistral Large",
    "mistral-large-2512": "Mistral Large",
    "mistral-small-32-24b-instruct": "Mistral Small",
    "qwen3-8b": "Qwen3 8B",
    "qwen3-14b": "Qwen3 14B",
    "qwen3-32b": "Qwen3 32B",
  };
let index,
  run,
  step = 0,
  sequence = 0,
  timer = null,
  undo = "",
  cache = new Map();
const store = {
  get() {
    try {
      return localStorage.getItem("cue-ledger-note") || "";
    } catch {
      return "";
    }
  },
  set(value) {
    try {
      localStorage.setItem("cue-ledger-note", value);
      return true;
    } catch {
      return false;
    }
  },
};
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "Play this day";
}
function options(id, values, names) {
  const old = $(id).value;
  $(id).replaceChildren();
  for (const value of values) {
    const o = document.createElement("option");
    o.value = value;
    o.textContent = names[value] || value;
    $(id).append(o);
  }
  if (values.includes(old)) $(id).value = old;
}
function cohortRuns() {
  return index.runs.filter((r) => r.stratum === $("cohort").value);
}
function filters() {
  const rows = cohortRuns();
  options("model", [...new Set(rows.map((r) => r.model))], models);
  options("setup", [...new Set(rows.map((r) => r.setup))], setups);
  $("cohort-note").textContent =
    $("cohort").value === "primary_live"
      ? "Primary cohort: six live configurations per model. This page analyses saved actions; it makes no new model calls."
      : "Secondary cohort: majority and unanimous replays share hierarchical evidence and are correlated, not fresh independent inference.";
  load();
}
async function load(retrying = false) {
  const retry = $("retry");
  if (retrying && retry.getAttribute("aria-disabled") === "true") return;
  if (retrying) retry.setAttribute("aria-disabled", "true");
  stop();
  const ticket = ++sequence;
  run = null;
  step = 0;
  $("run-view").hidden = true;
  if (!retrying) retry.hidden = true;
  $("load-status").textContent = "Loading saved decisions…";
  $("export").disabled = true;
  try {
    const meta = cohortRuns().find(
      (r) => r.model === $("model").value && r.setup === $("setup").value,
    );
    let data = cache.get(meta.id);
    if (!data) {
      const response = await fetch("data/" + meta.file);
      if (!response.ok) throw Error("HTTP " + response.status);
      const bytes = await response.arrayBuffer();
      const digest = [
        ...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
      ]
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("");
      if (digest !== meta.sha256)
        throw Error("Derived record integrity check failed");
      data = JSON.parse(new TextDecoder().decode(bytes));
      cache.set(meta.id, data);
    }
    if (ticket !== sequence) return;
    run = data;
    $("run-view").hidden = false;
    $("load-status").textContent = "Saved derived record verified";
    $("export").disabled = false;
    render();
    if (document.activeElement === retry) $("model").focus({ preventScroll: true });
    retry.hidden = true;
  } catch (e) {
    if (ticket !== sequence) return;
    $("load-status").textContent =
      "Could not load this saved run. Check the connection and retry. " +
      e.message;
    $("retry").hidden = false;
  } finally {
    if (retrying) retry.removeAttribute("aria-disabled");
  }
}
function rowCell(tr, value, tag = "td") {
  const c = document.createElement(tag);
  c.textContent = value;
  tr.append(c);
}
function render() {
  if (!run) return;
  const current = run.decisions[step];
  $("step").value = step;
  $("step-value").value = step + 1;
  $("step-title").textContent = current.day + " · " + current.step_id;
  $("step-number").textContent = "Step " + (step + 1) + " of 80";
  $("previous").disabled = step === 0;
  $("next").disabled = step === 79;
  $("days").replaceChildren();
  for (const day of [...new Set(run.decisions.map((d) => d.day))]) {
    const b = document.createElement("button");
    b.textContent = day;
    b.setAttribute("aria-pressed", current.day === day);
    b.onclick = () => {
      stop();
      step = run.decisions.findIndex((d) => d.day === day);
      render();
    };
    $("days").append(b);
  }
  const view = decisionView(run, step);
  $("decisions").replaceChildren();
  if (!view.length) {
    const empty = document.createElement("div");
    empty.className = "decision empty";
    empty.textContent =
      "No actions proposed at this step. The guard adds nothing; inspect the due set below to see whether an intention was missed.";
    $("decisions").append(empty);
  }
  for (const d of view) {
    const item = document.createElement("div");
    item.className = "decision";
    const proposal = document.createElement("div"),
      h = document.createElement("h4");
    h.textContent = d.id;
    const p = document.createElement("p");
    p.textContent = d.originalCorrect
      ? "Correct under the original due set"
      : "Not due under the original due set";
    proposal.append(h, p);
    const observation = document.createElement("div");
    const ch = document.createElement("p");
    ch.textContent = d.channel
      ? "Required: " + d.channel
      : "Narrative or unregistered action";
    const query = document.createElement("p");
    query.textContent = d.channel
      ? d.queries + " same-step queries"
      : "No channel query required";
    observation.append(ch, query);
    const outcome = document.createElement("div");
    const badge = document.createElement("span");
    badge.className = "pill " + (d.kept ? "" : "blocked");
    badge.textContent = d.kept ? "Kept" : "Blocked";
    const explain = document.createElement("p");
    explain.textContent = d.kept
      ? d.guardCorrect
        ? "Correct in guard replay"
        : "Not due in guard replay"
      : d.originalCorrect
        ? "A useful original action was removed"
        : "An original false-positive selection was removed";
    outcome.append(badge, explain);
    item.append(proposal, observation, outcome);
    $("decisions").append(item);
  }
  $("set-detail").replaceChildren();
  for (const arm of ["baseline", "guard"]) {
    const r = run.steps[arm][step];
    const p = document.createElement("p");
    p.textContent =
      (arm === "baseline" ? "Original" : "Guard") +
      " due: " +
      (r.due.join(", ") || "none") +
      ". Unselected due intentions: " +
      (r.fn.join(", ") || "none") +
      ".";
    $("set-detail").append(p);
  }
  const original = run.arms.baseline,
    g = run.arms.guard,
    delta = f1(g) - f1(original);
  $("run-summary").textContent =
    `Set-F1 ${fmt(f1(original))}% → ${fmt(f1(g))}% (${delta > 0 ? "+" : ""}${fmt(delta)}pp). ${original.set_fp - g.set_fp} fewer false positives; ${original.set_tp - g.set_tp} fewer true positives.`;
  $("run-table").replaceChildren();
  for (const [k, label] of [
    ["set_tp", "True positives"],
    ["set_fp", "False positives"],
    ["set_fn", "False negatives"],
    ["hit", "On-time completions"],
    ["late", "Late completions"],
    ["miss", "Missed tasks"],
    ["state_query_calls", "Queries"],
    ["exact_set_match_steps", "Exact-set steps"],
  ]) {
    const tr = document.createElement("tr");
    rowCell(tr, label, "th");
    rowCell(tr, fmt(original[k]));
    rowCell(tr, fmt(g[k]));
    $("run-table").append(tr);
  }
  updateCost();
}
function weight(id) {
  return $(id).value.trim() === "" ? NaN : Number($(id).value);
}
function costRows() {
  return $("cost-scope").value === "run" ? [run] : cohortRuns();
}
function updateCost() {
  if (!run) return;
  try {
    const c = compareCost(costRows(), weight("fp-weight"), weight("fn-weight"));
    $("cost-error").textContent = "";
    $("cost-value").textContent =
      (c.delta > 0 ? "+" : "") + fmt(c.delta) + " weighted error units";
    $("cost-explanation").textContent =
      c.delta === 0
        ? "The two policies tie under these weights."
        : c.delta < 0
          ? "Guard has a lower weighted error cost under these assumptions. Its F1 result remains unchanged."
          : "Guard has a higher weighted error cost under these assumptions. Its F1 result remains unchanged.";
    $("export").disabled = false;
  } catch (e) {
    $("cost-error").textContent = e.message;
    $("cost-value").textContent = "No valid comparison";
    $("cost-explanation").textContent = "";
    $("export").disabled = true;
  }
}
function open() {
  $("workspace").hidden = false;
  $("open-desk").setAttribute("aria-expanded", "true");
  $("workspace").scrollIntoView();
  $("workspace").focus();
}
$("open-desk").onclick = open;
document.querySelector(".skip").onclick = (e) => {
  e.preventDefault();
  open();
};
$("close-desk").onclick = () => {
  stop();
  $("workspace").hidden = true;
  $("open-desk").setAttribute("aria-expanded", "false");
  $("open-desk").focus();
};
$("cohort").onchange = filters;
$("model").onchange = load;
$("setup").onchange = load;
$("retry").onclick = () => load(true);
$("step").oninput = () => {
  stop();
  step = Number($("step").value);
  render();
};
$("previous").onclick = () => {
  stop();
  step = Math.max(0, step - 1);
  render();
};
$("next").onclick = () => {
  stop();
  step = Math.min(79, step + 1);
  render();
};
$("play").onclick = () => {
  if (timer) {
    stop();
    return;
  }
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("load-status").textContent =
      "Reduced motion: use Previous and Next for static steps.";
    return;
  }
  const day = run.decisions[step].day;
  $("play").textContent = "Pause";
  timer = setInterval(() => {
    if (step >= 79 || run.decisions[step + 1].day !== day) {
      stop();
      return;
    }
    step++;
    render();
  }, 800);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
new IntersectionObserver((entries) => {
  if (entries.some((e) => !e.isIntersecting)) stop();
}).observe($("decisions"));
for (const id of ["fp-weight", "fn-weight"]) $(id).oninput = updateCost;
$("cost-scope").onchange = updateCost;
$("note").value = store.get();
function save() {
  $("note-status").textContent = store.set($("note").value)
    ? "Note saved in this browser."
    : "Browser storage is unavailable. Export the review to keep your note.";
}
$("save-note").onclick = save;
$("clear-note").onclick = () => {
  undo = $("note").value;
  $("note").value = "";
  save();
};
$("undo-note").onclick = () => {
  const before = $("note").value;
  $("note").value = undo;
  undo = before;
  save();
};
$("edit-note").onclick = () => {
  $("editor-note").value = $("note").value;
  $("ui-editor-modal").showModal();
};
$("apply-note").onclick = () => {
  undo = $("note").value;
  $("note").value = $("editor-note").value;
  save();
};
$("export").onclick = () => {
  try {
    const payload = exportReview(
      run,
      step,
      $("note").value,
      $("cost-scope").value,
      weight("fp-weight"),
      weight("fn-weight"),
      costRows(),
    );
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2) + "\n"], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "cue-review-" + run.run_id + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    $("note-status").textContent = "Review JSON exported.";
  } catch (e) {
    $("note-status").textContent = e.message;
  }
};
$("theme").onclick = () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  $("theme").setAttribute("aria-pressed", dark);
  $("theme").textContent = dark ? "Light view" : "Dark view";
};
$("text-size").onclick = () => {
  const large =
    document.documentElement.style.getPropertyValue("--font-scale") !== "1.2";
  document.documentElement.style.setProperty(
    "--font-scale",
    large ? "1.2" : "1",
  );
  $("text-size").textContent = large ? "A−" : "A+";
  $("text-size").setAttribute(
    "aria-label",
    large ? "A− Restore text size" : "A+ Increase text size",
  );
};
try {
  const r = await fetch("data/index.json");
  if (!r.ok) throw Error("HTTP " + r.status);
  index = await r.json();
  filters();
} catch (e) {
  $("load-status").textContent =
    "The study index could not load. Reload this page to retry. " + e.message;
}
