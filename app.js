// ============ Storage helpers (data stays in the browser) ============
const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem("st_" + key); return v ? JSON.parse(v) : fallback; }
    catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("st_" + key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }
};
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ============ Tabs ============
function showTab(name) {
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  $$(".panel").forEach((p) => p.classList.toggle("active", p.id === name));
  store.set("tab", name);
}
$$(".tab").forEach((t) => t.addEventListener("click", () => showTab(t.dataset.tab)));
showTab(store.get("tab", "gpa"));

// ============ GPA calculator ============
const GRADES = { "A": 4.0, "A-": 3.7, "B+": 3.3, "B": 3.0, "B-": 2.7, "C+": 2.3, "C": 2.0, "C-": 1.7, "D+": 1.3, "D": 1.0, "F": 0.0 };
let courses = store.get("courses", [
  { id: uid(), name: "", credits: 3, grade: "A" },
  { id: uid(), name: "", credits: 3, grade: "B" }
]);

function renderCourses() {
  const list = $("#courseList");
  list.innerHTML = "";
  courses.forEach((c) => {
    const row = document.createElement("div");
    row.className = "course-row";
    row.innerHTML = `
      <input type="text" placeholder="e.g. MAT 171" value="${escapeHtml(c.name)}" data-k="name">
      <input type="number" min="0" max="12" step="0.5" value="${c.credits}" data-k="credits">
      <select data-k="grade">${Object.keys(GRADES).map((g) => `<option ${g === c.grade ? "selected" : ""}>${g}</option>`).join("")}</select>
      <button class="icon-btn" title="Remove course" aria-label="Remove course">✕</button>`;
    row.querySelectorAll("[data-k]").forEach((el) => {
      el.addEventListener("input", () => {
        c[el.dataset.k] = el.dataset.k === "credits" ? parseFloat(el.value) || 0 : el.value;
        saveAndCalc();
      });
    });
    row.querySelector(".icon-btn").addEventListener("click", () => {
      courses = courses.filter((x) => x.id !== c.id);
      renderCourses();
      saveAndCalc();
    });
    list.appendChild(row);
  });
}

function saveAndCalc() {
  store.set("courses", courses);
  let points = 0, credits = 0;
  courses.forEach((c) => { points += GRADES[c.grade] * c.credits; credits += c.credits; });
  const gpa = credits ? points / credits : 0;
  $("#gpaValue").textContent = gpa.toFixed(2);
  $("#creditTotal").textContent = credits;

  const prevGpa = parseFloat($("#prevGpa").value);
  const prevCredits = parseFloat($("#prevCredits").value);
  store.set("prev", { gpa: $("#prevGpa").value, credits: $("#prevCredits").value });
  if (!isNaN(prevGpa) && !isNaN(prevCredits) && prevCredits + credits > 0) {
    const cum = (prevGpa * prevCredits + points) / (prevCredits + credits);
    $("#cumGpa").textContent = cum.toFixed(2);
  } else {
    $("#cumGpa").textContent = "—";
  }
}

$("#addCourse").addEventListener("click", () => {
  courses.push({ id: uid(), name: "", credits: 3, grade: "A" });
  renderCourses();
  saveAndCalc();
});
const prev = store.get("prev", { gpa: "", credits: "" });
$("#prevGpa").value = prev.gpa;
$("#prevCredits").value = prev.credits;
$("#prevGpa").addEventListener("input", saveAndCalc);
$("#prevCredits").addEventListener("input", saveAndCalc);
renderCourses();
saveAndCalc();

// ============ Pomodoro timer ============
const settings = store.get("timerSettings", { focus: 25, short: 5, long: 15 });
$("#setFocus").value = settings.focus;
$("#setShort").value = settings.short;
$("#setLong").value = settings.long;

let mode = "focus";
let remaining = settings.focus * 60;
let total = remaining;
let ticker = null;
let endsAt = null;

const ring = $("#ringFg");
const CIRC = 2 * Math.PI * 90;
ring.style.strokeDasharray = CIRC;

const today = new Date().toDateString();
let sessions = store.get("sessions", { day: today, count: 0 });
if (sessions.day !== today) sessions = { day: today, count: 0 };
$("#sessionCount").textContent = sessions.count;

function drawTimer() {
  const m = Math.floor(remaining / 60).toString().padStart(2, "0");
  const s = Math.floor(remaining % 60).toString().padStart(2, "0");
  $("#timeDisplay").textContent = `${m}:${s}`;
  ring.style.strokeDashoffset = CIRC * (1 - remaining / total);
  document.title = ticker ? `${m}:${s} · ${mode === "focus" ? "Focus" : "Break"}` : "Study Toolkit — Free tools for students";
}

function setMode(newMode) {
  stopTimer();
  mode = newMode;
  $$(".mode").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  remaining = total = settings[mode] * 60;
  drawTimer();
}

function stopTimer() {
  clearInterval(ticker);
  ticker = null;
  $("#startBtn").textContent = "Start";
}

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.25, 0.5].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = [660, 880, 990][i];
      g.gain.setValueAtTime(0.2, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.4);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.4);
    });
  } catch { /* audio not available */ }
}

$("#startBtn").addEventListener("click", () => {
  if (ticker) { stopTimer(); drawTimer(); return; }
  endsAt = Date.now() + remaining * 1000;   // wall-clock based so it stays accurate in background tabs
  $("#startBtn").textContent = "Pause";
  ticker = setInterval(() => {
    remaining = Math.max(0, Math.round((endsAt - Date.now()) / 1000));
    drawTimer();
    if (remaining === 0) {
      stopTimer();
      chime();
      if (mode === "focus") {
        sessions.count++;
        store.set("sessions", sessions);
        $("#sessionCount").textContent = sessions.count;
        setMode(sessions.count % 4 === 0 ? "long" : "short");
      } else {
        setMode("focus");
      }
    }
  }, 250);
  drawTimer();
});
$("#resetBtn").addEventListener("click", () => setMode(mode));
$$(".mode").forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
[["#setFocus", "focus"], ["#setShort", "short"], ["#setLong", "long"]].forEach(([sel, key]) => {
  $(sel).addEventListener("change", (e) => {
    settings[key] = Math.min(120, Math.max(1, parseInt(e.target.value) || 1));
    e.target.value = settings[key];
    store.set("timerSettings", settings);
    if (!ticker && mode === key) setMode(key);
  });
});
drawTimer();

// ============ Assignment tracker ============
let tasks = store.get("tasks", []);
let taskFilter = "all";

function daysUntil(dateStr) {
  const due = new Date(dateStr + "T00:00:00");
  const now = new Date(); now.setHours(0, 0, 0, 0);
  return Math.round((due - now) / 86400000);
}

function dueBadge(t) {
  if (t.done) return `<span class="badge ok">Done</span>`;
  const d = daysUntil(t.due);
  if (d < 0) return `<span class="badge overdue">${-d}d overdue</span>`;
  if (d === 0) return `<span class="badge overdue">Due today</span>`;
  if (d === 1) return `<span class="badge soon">Tomorrow</span>`;
  if (d <= 3) return `<span class="badge soon">In ${d} days</span>`;
  const label = new Date(t.due + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return `<span class="badge">${label}</span>`;
}

function renderTasks() {
  store.set("tasks", tasks);
  const list = $("#taskList");
  const shown = tasks
    .filter((t) => taskFilter === "all" || (taskFilter === "done" ? t.done : !t.done))
    .sort((a, b) => a.done - b.done || a.due.localeCompare(b.due));
  list.innerHTML = "";
  shown.forEach((t) => {
    const li = document.createElement("li");
    li.className = "task-item" + (t.done ? " done" : "");
    li.innerHTML = `
      <input type="checkbox" ${t.done ? "checked" : ""} aria-label="Mark done">
      <div><div class="task-name">${escapeHtml(t.name)}</div>${t.course ? `<div class="task-course">${escapeHtml(t.course)}</div>` : ""}</div>
      ${dueBadge(t)}
      <button class="icon-btn" aria-label="Delete">✕</button>`;
    li.querySelector("input").addEventListener("change", () => { t.done = !t.done; renderTasks(); });
    li.querySelector(".icon-btn").addEventListener("click", () => { tasks = tasks.filter((x) => x.id !== t.id); renderTasks(); });
    list.appendChild(li);
  });
  $("#taskEmpty").style.display = shown.length ? "none" : "block";
}

$("#taskForm").addEventListener("submit", (e) => {
  e.preventDefault();
  tasks.push({ id: uid(), name: $("#taskName").value.trim(), course: $("#taskCourse").value.trim(), due: $("#taskDue").value, done: false });
  $("#taskName").value = "";
  $("#taskName").focus();
  renderTasks();
});
$$(".chip").forEach((c) => c.addEventListener("click", () => {
  taskFilter = c.dataset.filter;
  $$(".chip").forEach((x) => x.classList.toggle("active", x === c));
  renderTasks();
}));
renderTasks();

// ============ Flashcards ============
let deck = store.get("deck", [
  { id: uid(), front: "What does GPA stand for?", back: "Grade Point Average", known: false },
  { id: uid(), front: "Pomodoro technique: how long is one focus block?", back: "25 minutes, followed by a 5-minute break", known: false }
]);
let order = deck.map((c) => c.id);
let pos = 0;

function studyCards() {
  const hide = $("#hideKnown").checked;
  return order.map((id) => deck.find((c) => c.id === id)).filter((c) => c && (!hide || !c.known));
}

function renderDeck() {
  store.set("deck", deck);
  $("#deckCount").textContent = deck.length;
  $("#knownCount").textContent = deck.filter((c) => c.known).length;
  const list = $("#deckList");
  list.innerHTML = "";
  deck.forEach((c) => {
    const li = document.createElement("li");
    if (c.known) li.className = "known";
    li.innerHTML = `<span>${escapeHtml(c.front)}</span><button class="icon-btn" aria-label="Delete card">✕</button>`;
    li.querySelector("button").addEventListener("click", () => {
      deck = deck.filter((x) => x.id !== c.id);
      order = order.filter((id) => id !== c.id);
      renderDeck();
    });
    list.appendChild(li);
  });
  renderStudy();
}

function renderStudy() {
  const cards = studyCards();
  $("#flashcard").classList.remove("flipped");
  if (!cards.length) {
    $("#flashFront").textContent = deck.length ? "You know every card. Nice work! 🎉" : "Add some cards to start studying";
    $("#flashBack").textContent = "";
    $("#cardPos").textContent = "0 / 0";
    return;
  }
  if (pos >= cards.length) pos = 0;
  if (pos < 0) pos = cards.length - 1;
  // wait for the flip-back animation before swapping text so the answer isn't revealed
  setTimeout(() => {
    $("#flashFront").textContent = cards[pos].front;
    $("#flashBack").textContent = cards[pos].back;
  }, 150);
  $("#cardPos").textContent = `${pos + 1} / ${cards.length}`;
}

$("#cardForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const card = { id: uid(), front: $("#cardFront").value.trim(), back: $("#cardBack").value.trim(), known: false };
  deck.push(card);
  order.push(card.id);
  $("#cardFront").value = "";
  $("#cardBack").value = "";
  $("#cardFront").focus();
  renderDeck();
});
const flip = () => $("#flashcard").classList.toggle("flipped");
$("#flashcard").addEventListener("click", flip);
$("#flashcard").addEventListener("keydown", (e) => {
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); }
  if (e.key === "ArrowRight") { pos++; renderStudy(); }
  if (e.key === "ArrowLeft") { pos--; renderStudy(); }
});
$("#nextCard").addEventListener("click", () => { pos++; renderStudy(); });
$("#prevCard").addEventListener("click", () => { pos--; renderStudy(); });
$("#shuffleCards").addEventListener("click", () => {
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  pos = 0;
  renderStudy();
});
$("#knowCard").addEventListener("click", () => {
  const cards = studyCards();
  if (!cards.length) return;
  cards[pos].known = true;
  if (!$("#hideKnown").checked) pos++;
  renderDeck();
});
$("#hideKnown").addEventListener("change", () => { pos = 0; renderStudy(); });
renderDeck();

// ============ Clear data ============
$("#clearAll").addEventListener("click", () => {
  if (!confirm("Delete all your courses, assignments and flashcards from this browser?")) return;
  Object.keys(localStorage).filter((k) => k.startsWith("st_")).forEach((k) => localStorage.removeItem(k));
  location.reload();
});
