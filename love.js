"use strict";

// Clean runtime entry to avoid duplicated legacy scripts.
// Keep this file as the single source for site interactions.

const DEFAULT_BIRTHDAY = { month: 3, day: 31 };
const STORAGE_KEY = "jahanwi_countdown_data_v6";
const MAX_DAILY_MESSAGES = 24;

const DAILY_MESSAGES = [
  "Day 1: Tiny reminder that your smile upgrades every timeline.",
  "Day 2: Your laugh is a soft reboot for tired days.",
  "Day 3: Achievement unlocked: main character energy.",
  "Day 4: Secret packet: you make ordinary moments glow.",
  "Day 5: You are a living neon sign that says joy here.",
  "Day 6: Cosmic log: kindness level is permanently maxed.",
  "Day 7: Your presence makes silence feel safe.",
  "Day 8: Every memory with you compiles perfectly.",
  "Day 9: Retro fact: your vibe is timeless software.",
  "Day 10: You turn rainy days into movie scenes.",
  "Day 11: You are still the best part of every plot.",
  "Day 12: Sending one invisible high-five from the future.",
  "Day 13: You are proof that magic can be normal.",
  "Day 14: Your heart is louder than any noise.",
  "Day 15: Energy report: your glow is contagious.",
  "Day 16: Mission file says: protect your peace always.",
  "Day 17: You make people feel seen. That is rare power.",
  "Day 18: Love this: even your chaos feels beautiful.",
  "Day 19: You are poetry in pixel form.",
  "Day 20: Universe patch note: Jahanwi remains iconic.",
  "Day 21: You make time slower in the nicest way.",
  "Day 22: Your birthday orbit is almost here.",
  "Day 23: Final warm-up: big sparkle incoming.",
  "Day 24: Tomorrow is the grand launch. You are loved."
];

const FAIL_COMMENTS = [
  "Oops, not this one. Still very cute though.",
  "Close one. Comeback arc loading.",
  "Wrong key, right energy. Try again.",
  "Fine, send me to retro-hell. I am still cheering for you.",
  "Missed by pixels. You totally got this.",
  "Support mode on: I believe in you."
];

const HAPPY_LINES = [
  "You are glowing today, i mean you do that daily don't you? YES.",
  "Caught you smiling.",
  "Every day is better with you here.",
  "Tiny hug delivery complete.",
  "Retro report: cuteness overload detected.",
  "Soft kiss pinged to your timeline and to your forehead too."
];

const EMOJI_ROUNDS = [
  { q: "Daily mood packet:", opts: ["💚", "🌙", "⭐"], ans: "💚", r: "Correct. You caught my smile." },
  { q: "Current vibe:", opts: ["💌", "🦋", "🌧️"], ans: "💌", r: "Yes. Love note unlocked." },
  { q: "Today feels like:", opts: ["🌸", "✨", "☁️"], ans: "✨", r: "Exactly. Sparkly energy unlocked." }
];

const dom = {
  countdown: document.getElementById("countdown"),
  statusLine: document.getElementById("statusLine"),
  dailyList: document.getElementById("dailyList"),
  unlockMeta: document.getElementById("unlockMeta"),
  soundToggle: document.getElementById("soundToggle"),
  settingsToggle: document.getElementById("settingsToggle"),
  settingsPanel: document.getElementById("settingsPanel"),
  settingsForm: document.getElementById("settingsForm"),
  monthInput: document.getElementById("monthInput"),
  dayInput: document.getElementById("dayInput"),
  settingsStatus: document.getElementById("settingsStatus"),
  startGame: document.getElementById("startGame"),
  resetGame: document.getElementById("resetGame"),
  gameStatus: document.getElementById("gameStatus"),
  gameSecret: document.getElementById("gameSecret"),
  padGrid: document.getElementById("padGrid"),
  diskMessage: document.getElementById("diskMessage"),
  birthdaySpecial: document.getElementById("birthdaySpecial"),
  totalWins: document.getElementById("totalWins"),
  totalFails: document.getElementById("totalFails"),
  dailyUnlocked: document.getElementById("dailyUnlocked"),
  giftGrid: document.getElementById("giftGrid"),
  stickerStack: document.getElementById("stickerStack"),
  catchStart: document.getElementById("catchStart"),
  catchStatus: document.getElementById("catchStatus"),
  catchField: document.getElementById("catchField"),
  catchTaunt: document.getElementById("catchTaunt"),
  memoryStart: document.getElementById("memoryStart"),
  memoryStatus: document.getElementById("memoryStatus"),
  memoryGrid: document.getElementById("memoryGrid"),
  memoryTaunt: document.getElementById("memoryTaunt"),
  dodgeStart: document.getElementById("dodgeStart"),
  dodgeStatus: document.getElementById("dodgeStatus"),
  dodgeField: document.getElementById("dodgeField"),
  runner: document.getElementById("runner"),
  dodgeTaunt: document.getElementById("dodgeTaunt"),
  emojiNew: document.getElementById("emojiNew"),
  emojiPrompt: document.getElementById("emojiPrompt"),
  emojiOptions: document.getElementById("emojiOptions"),
  emojiTaunt: document.getElementById("emojiTaunt"),
  emojiReward: document.getElementById("emojiReward"),
  cursorDot: document.getElementById("cursorDot"),
  cursorRing: document.getElementById("cursorRing")
};

const state = {
  birthday: { ...DEFAULT_BIRTHDAY },
  soundOn: true,
  openedByYear: {},
  wins: 0,
  fails: 0,
  stickers: [],
  tauntIndex: 0,
  signal: { sequence: [], input: [], level: 0, accepting: false },
  catchRunning: false,
  dodge: { running: false, x: 50, sec: 0, timer: null, spawn: null },
  pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2 }
};

let audioContext = null;
const today = () => new Date().toISOString().slice(0, 10);
const year = () => String(new Date().getFullYear());
const birthdayDate = (y) => new Date(y, state.birthday.month - 1, state.birthday.day, 0, 0, 0, 0);

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const p = JSON.parse(raw);
    if (p.birthday) state.birthday = p.birthday;
    if (typeof p.soundOn === "boolean") state.soundOn = p.soundOn;
    if (p.openedByYear) state.openedByYear = p.openedByYear;
    state.wins = p.wins || 0;
    state.fails = p.fails || 0;
    state.stickers = p.stickers || [];
  } catch (_err) {}
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function refreshTimeAndMode() {
  const now = new Date();
  const b = birthdayDate(now.getFullYear());
  const isBirthday = now.toDateString() === b.toDateString();
  const target = isBirthday ? new Date(now.getTime() + 86400000) : (b > now ? b : birthdayDate(now.getFullYear() + 1));
  const diff = target - now;
  const dd = Math.floor(diff / 86400000);
  const hh = Math.floor((diff / 3600000) % 24);
  const mm = Math.floor((diff / 60000) % 60);
  const ss = Math.floor((diff / 1000) % 60);
  dom.countdown.innerHTML = [["DAYS", dd], ["HOURS", hh], ["MIN", mm], ["SEC", ss]]
    .map(([l, v]) => `<div class="time-box"><span class="time-value">${String(v).padStart(2, "0")}</span><span class="time-label">${l}</span></div>`).join("");
  dom.statusLine.textContent = isBirthday ? "HAPPY BIRTHDAY, JAHANWI! Princess mode unlocked." : `${dd} day(s) until the next birthday orbit.`;
  dom.birthdaySpecial.classList.toggle("hidden", !isBirthday);
  document.body.classList.toggle("birthday-peak", isBirthday);
}

function pop(text) {
  const n = document.createElement("div");
  n.className = "floating-note";
  n.textContent = text;
  n.style.left = `${12 + Math.random() * 76}%`;
  n.style.bottom = `${10 + Math.random() * 20}%`;
  document.body.appendChild(n);
  setTimeout(() => n.remove(), 2200);
}

function sparkleAt(x, y) {
  for (let i = 0; i < 5; i += 1) {
    const s = document.createElement("div");
    s.className = "sparkle";
    s.style.left = `${x + (Math.random() * 22 - 11)}px`;
    s.style.top = `${y + (Math.random() * 22 - 11)}px`;
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 500);
  }
}

function heartBurst(x = state.pointer.x, y = state.pointer.y) {
  for (let i = 0; i < 6; i += 1) {
    const h = document.createElement("div");
    h.className = "click-heart";
    h.textContent = Math.random() > 0.5 ? "💚" : "✨";
    h.style.left = `${x}px`;
    h.style.top = `${y}px`;
    h.style.setProperty("--dx", `${Math.random() * 80 - 40}px`);
    h.style.setProperty("--dy", `${-40 - Math.random() * 50}px`);
    document.body.appendChild(h);
    setTimeout(() => h.remove(), 900);
  }
}

function confettiBurst() {
  for (let i = 0; i < 24; i += 1) {
    const c = document.createElement("div");
    c.className = "confetti";
    c.style.left = `${Math.random() * 100}%`;
    c.style.top = `${-20 - Math.random() * 40}px`;
    c.style.animationDuration = `${1.4 + Math.random() * 1.4}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3200);
  }
}

function ensureAudio() {
  if (!state.soundOn) return false;
  if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
  return true;
}

function beep(f, d, type, g) {
  if (!ensureAudio()) return;
  const o = audioContext.createOscillator();
  const a = audioContext.createGain();
  o.type = type; o.frequency.value = f; o.connect(a); a.connect(audioContext.destination);
  const n = audioContext.currentTime;
  a.gain.setValueAtTime(0.0001, n);
  a.gain.exponentialRampToValueAtTime(g, n + 0.01);
  a.gain.exponentialRampToValueAtTime(0.0001, n + d);
  o.start(n); o.stop(n + d + 0.01);
}

function playClick() { beep(520, 0.04, "square", 0.014); }
function playHover() { beep(390, 0.03, "triangle", 0.008); }
function playError() { beep(180, 0.12, "sawtooth", 0.02); }
function playChime() { beep(650, 0.06, "sine", 0.012); setTimeout(() => beep(820, 0.08, "sine", 0.012), 70); }

function renderDailyUnlocks() {
  const unlocked = Math.min(MAX_DAILY_MESSAGES, (state.openedByYear[year()] || []).length);
  dom.unlockMeta.textContent = `Unlocked ${unlocked}/${MAX_DAILY_MESSAGES} this year (${year()}).`;
  dom.dailyList.innerHTML = DAILY_MESSAGES.map((m, i) => i < unlocked ? `<li>${m}</li>` : `<li class="locked">[LOCKED DATA PACKET ${i + 1}]</li>`).join("");
  dom.dailyUnlocked.textContent = `Daily unlocks: ${Math.min(4, Math.floor(unlocked / 3) + 1)}/4`;
}

function renderRewards() {
  dom.totalWins.textContent = `Wins: ${state.wins}`;
  dom.totalFails.textContent = `Fails: ${state.fails}`;
  dom.stickerStack.innerHTML = state.stickers.slice(-14).map((s) => `<span class="sticker">${s}</span>`).join("");
  const unlocked = Math.min(6, Math.floor(state.wins / 2) + 1);
  dom.giftGrid.innerHTML = new Array(6).fill(0).map((_, i) => {
    const g = ["NEON NOTE", "STAR TOKEN", "PIXEL ROSE", "SONG CARD", "HEART KEY", "BIRTHDAY CROWN"][i];
    return i < unlocked
      ? `<button class="gift unlocked gift-btn" type="button"><div class="gift-title">${g}</div><div class="gift-body">Tap me</div></button>`
      : `<div class="gift locked"><div class="gift-title">${g}</div><div class="gift-body">[Locked]</div></div>`;
  }).join("");
}

function fail(tauntEl) {
  state.fails += 1;
  const t = FAIL_COMMENTS[state.tauntIndex % FAIL_COMMENTS.length];
  state.tauntIndex += 1;
  if (tauntEl) tauntEl.textContent = t;
  saveState();
  renderRewards();
  pop(t);
  playError();
}

function win(msg) {
  state.wins += 1;
  state.stickers.push("💚");
  saveState();
  renderRewards();
  pop(msg);
  confettiBurst();
  heartBurst();
  playChime();
}

function setupSettings() {
  dom.monthInput.value = String(state.birthday.month);
  dom.dayInput.value = String(state.birthday.day);
  dom.soundToggle.textContent = state.soundOn ? "SFX: ON" : "SFX: OFF";
  dom.settingsToggle.addEventListener("click", () => dom.settingsPanel.classList.toggle("hidden"));
  dom.soundToggle.addEventListener("click", () => { state.soundOn = !state.soundOn; dom.soundToggle.textContent = state.soundOn ? "SFX: ON" : "SFX: OFF"; saveState(); });
  dom.settingsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.birthday = { month: Number(dom.monthInput.value), day: Number(dom.dayInput.value) };
    saveState();
    refreshTimeAndMode();
    dom.settingsStatus.textContent = "Birthday saved.";
  });
}

function setupSignalGame() {
  const pads = Array.from(dom.padGrid.querySelectorAll(".pad"));
  const flash = (i) => { const p = pads[i]; p.classList.add("active"); setTimeout(() => p.classList.remove("active"), 220); };
  function next() {
    state.signal.level += 1; state.signal.input = []; state.signal.sequence.push(Math.floor(Math.random() * 4));
    state.signal.accepting = false; dom.gameStatus.textContent = `Round ${state.signal.level}: watch...`;
    state.signal.sequence.forEach((n, idx) => setTimeout(() => flash(n), (idx + 1) * 400));
    setTimeout(() => { state.signal.accepting = true; dom.gameStatus.textContent = "Your turn."; }, (state.signal.sequence.length + 1) * 430);
  }
  dom.startGame.addEventListener("click", () => { state.signal = { sequence: [], input: [], level: 0, accepting: false }; dom.gameSecret.textContent = ""; next(); });
  dom.resetGame.addEventListener("click", () => { state.signal = { sequence: [], input: [], level: 0, accepting: false }; dom.gameStatus.textContent = "Waiting for input..."; dom.gameSecret.textContent = ""; });
  pads.forEach((pad, idx) => pad.addEventListener("click", () => {
    if (!state.signal.accepting) return;
    flash(idx); state.signal.input.push(idx);
    const pos = state.signal.input.length - 1;
    if (state.signal.input[pos] !== state.signal.sequence[pos]) { dom.gameStatus.textContent = "Oops wrong signal."; fail(null); return; }
    if (state.signal.input.length === state.signal.sequence.length) {
      if (state.signal.level >= 4) { dom.gameStatus.textContent = "Signal complete."; dom.gameSecret.textContent = "Reward unlocked."; win("Signal solved. You caught a heart."); }
      else setTimeout(next, 300);
    }
  }));
}

function setupPixelCatch() {
  dom.catchStart.addEventListener("click", () => {
    if (state.catchRunning) return;
    state.catchRunning = true;
    let score = 0;
    let elapsed = 0;
    dom.catchTaunt.textContent = "";
    dom.catchField.innerHTML = "";
    dom.catchStatus.textContent = "Score: 0";

    const spawn = setInterval(() => {
      const heart = document.createElement("button");
      heart.type = "button";
      heart.className = "falling-heart";
      heart.textContent = Math.random() > 0.35 ? "💚" : "⭐";
      heart.style.left = `${Math.random() * 88}%`;
      heart.style.top = "-10px";
      heart.style.background = "transparent";
      heart.style.border = "none";

      let top = -10;
      const fall = setInterval(() => {
        top += 3.8;
        heart.style.top = `${top}px`;
        if (top > 220) {
          clearInterval(fall);
          heart.remove();
          if (state.catchRunning) fail(dom.catchTaunt);
        }
      }, 40);

      heart.addEventListener("click", () => {
        clearInterval(fall);
        heart.remove();
        score += 1;
        dom.catchStatus.textContent = `Score: ${score}`;
        pop("You caught my smile.");
        sparkleAt(state.pointer.x, state.pointer.y);
      });

      dom.catchField.appendChild(heart);
    }, 700);

    const timer = setInterval(() => {
      elapsed += 1;
      if (elapsed >= 16) {
        clearInterval(timer);
        clearInterval(spawn);
        state.catchRunning = false;
        if (score >= 10) win("Pixel Catch win. Tiny hug unlocked.");
        else dom.catchTaunt.textContent = "One more try, cutie. You were close.";
      }
    }, 1000);
  });
}

function setupMemoryMatch() {
  function newBoard() {
    const cards = ["🧸", "⭐", "💌", "🌸", "🧸", "⭐", "💌", "🌸"].sort(() => Math.random() - 0.5);
    let first = null;
    let lock = false;
    let matched = 0;
    dom.memoryStatus.textContent = "Matches: 0/4";
    dom.memoryTaunt.textContent = "";
    dom.memoryGrid.innerHTML = "";

    cards.forEach((sym) => {
      const c = document.createElement("button");
      c.type = "button";
      c.className = "memory-card";
      c.textContent = "?";
      c.dataset.sym = sym;

      c.addEventListener("click", () => {
        if (lock || c.classList.contains("matched") || c.classList.contains("flipped")) return;
        c.classList.add("flipped");
        c.textContent = sym;

        if (!first) {
          first = c;
          return;
        }

        if (first.dataset.sym === c.dataset.sym) {
          first.classList.add("matched");
          c.classList.add("matched");
          matched += 1;
          dom.memoryStatus.textContent = `Matches: ${matched}/4`;
          first = null;
          if (matched === 4) win("Memory complete. Spinning heart unlocked.");
        } else {
          lock = true;
          setTimeout(() => {
            first.classList.remove("flipped");
            c.classList.remove("flipped");
            first.textContent = "?";
            c.textContent = "?";
            first = null;
            lock = false;
            fail(dom.memoryTaunt);
          }, 460);
        }
      });

      dom.memoryGrid.appendChild(c);
    });
  }

  dom.memoryStart.addEventListener("click", newBoard);
  newBoard();
}

function setupRetroDodge() {
  window.addEventListener("keydown", (e) => {
    if (!state.dodge.running) return;
    if (e.key === "ArrowLeft") state.dodge.x = Math.max(6, state.dodge.x - 8);
    if (e.key === "ArrowRight") state.dodge.x = Math.min(94, state.dodge.x + 8);
    dom.runner.style.left = `${state.dodge.x}%`;
  });

  dom.dodgeStart.addEventListener("click", () => {
    if (state.dodge.running) return;
    state.dodge.running = true;
    state.dodge.x = 50;
    state.dodge.sec = 0;
    dom.runner.style.left = "50%";
    dom.dodgeStatus.textContent = "Time: 0s";
    dom.dodgeTaunt.textContent = "";
    dom.dodgeField.querySelectorAll(".dodge-obstacle").forEach((n) => n.remove());

    state.dodge.spawn = setInterval(() => {
      const o = document.createElement("div");
      o.className = "dodge-obstacle";
      o.style.left = `${Math.random() * 92}%`;
      dom.dodgeField.appendChild(o);

      let t = -20;
      const mv = setInterval(() => {
        t += 4;
        o.style.top = `${t}px`;
        if (!state.dodge.running) {
          clearInterval(mv);
          o.remove();
          return;
        }
        const a = o.getBoundingClientRect();
        const b = dom.runner.getBoundingClientRect();
        if (!(a.right < b.left || a.left > b.right || a.bottom < b.top || a.top > b.bottom)) {
          clearInterval(mv);
          end(false);
          return;
        }
        if (t > 190) {
          clearInterval(mv);
          o.remove();
        }
      }, 40);
    }, 620);

    state.dodge.timer = setInterval(() => {
      state.dodge.sec += 1;
      dom.dodgeStatus.textContent = `Time: ${state.dodge.sec}s`;
      if (state.dodge.sec >= 20) end(true);
    }, 1000);
  });

  function end(ok) {
    state.dodge.running = false;
    clearInterval(state.dodge.spawn);
    clearInterval(state.dodge.timer);
    dom.dodgeField.querySelectorAll(".dodge-obstacle").forEach((n) => n.remove());
    if (ok) win("You did it. Here is a hug.");
    else fail(dom.dodgeTaunt);
  }
}

function setupEmoji() {
  function round() {
    const cfg = EMOJI_ROUNDS[(state.openedByYear[year()] || []).length % EMOJI_ROUNDS.length];
    dom.emojiPrompt.textContent = cfg.q;
    dom.emojiReward.textContent = "";
    dom.emojiTaunt.textContent = "";
    dom.emojiOptions.innerHTML = [...cfg.opts]
      .sort(() => Math.random() - 0.5)
      .map((e) => `<button class="emoji-btn" type="button" data-v="${e}">${e}</button>`)
      .join("");
    dom.emojiOptions.querySelectorAll(".emoji-btn").forEach((btn) =>
      btn.addEventListener("click", () => {
        if ((btn.dataset.v || "") === cfg.ans) {
          dom.emojiReward.textContent = cfg.r;
          win("Emoji guess correct.");
        } else {
          fail(dom.emojiTaunt);
        }
      })
    );
  }

  dom.emojiNew.addEventListener("click", round);
  round();
}

function setupCursor() {
  window.addEventListener("mousemove", (e) => {
    state.pointer.x = e.clientX; state.pointer.y = e.clientY;
    dom.cursorDot.style.left = `${e.clientX}px`; dom.cursorDot.style.top = `${e.clientY}px`;
    dom.cursorRing.style.left = `${e.clientX}px`; dom.cursorRing.style.top = `${e.clientY}px`;
  });
  document.addEventListener("mousedown", () => dom.cursorRing.classList.add("click"));
  document.addEventListener("mouseup", () => dom.cursorRing.classList.remove("click"));
}

function setupLiveLoveLayer() {
  document.querySelectorAll("button, .disk, .pad, .memory-card, .emoji-btn").forEach((el) => {
    el.addEventListener("mouseenter", () => { sparkleAt(state.pointer.x, state.pointer.y); playHover(); dom.cursorRing.classList.add("hover"); });
    el.addEventListener("mouseleave", () => dom.cursorRing.classList.remove("hover"));
  });
  document.body.addEventListener("click", (e) => {
    const t = e.target;
    if (t instanceof HTMLElement && t.closest("button, input")) return;
    sparkleAt(e.clientX, e.clientY);
    heartBurst(e.clientX, e.clientY);
    pop(HAPPY_LINES[Math.floor(Math.random() * HAPPY_LINES.length)]);
    playClick();
  });
  document.querySelector(".title")?.addEventListener("dblclick", () => {
    pop("Hidden surprise: even if you say go to hell, love still wins.");
    confettiBurst();
  });
}

function startHappySpawner() {
  function loop() { pop(HAPPY_LINES[Math.floor(Math.random() * HAPPY_LINES.length)]); setTimeout(loop, 5000 + Math.floor(Math.random() * 5000)); }
  setTimeout(loop, 3500);
}

function setupGiftInteractions() {
  dom.giftGrid.addEventListener("click", (e) => {
    const t = e.target;
    if (!(t instanceof HTMLElement) || !t.closest(".gift-btn")) return;
    pop("Gift opened. Sending warm hug.");
    confettiBurst();
  });
}

function boot() {
  loadState();
  const y = year();
  if (!state.openedByYear[y]) state.openedByYear[y] = [];
  if (!state.openedByYear[y].includes(today())) state.openedByYear[y].push(today());
  saveState();
  refreshTimeAndMode();
  setInterval(refreshTimeAndMode, 1000);
  renderDailyUnlocks();
  renderRewards();
  setupSettings();
  setupSignalGame();
  setupPixelCatch();
  setupMemoryMatch();
  setupRetroDodge();
  setupEmoji();
  setupCursor();
  setupLiveLoveLayer();
  setupGiftInteractions();
  startHappySpawner();
}

boot();
