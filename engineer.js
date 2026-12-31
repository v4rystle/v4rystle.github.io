// Race engineer, weather and tyre rules
let rate = 1, virtual = performance.now(), realLast = performance.now();
const realFrame = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = cb => realFrame(t => {
  virtual += Math.max(0, t - realLast) * rate; realLast = t; cb(virtual);
});

const any = list => list[Math.floor(Math.random() * list.length)];
const DRY = ["Soft", "Medium", "Hard"], isDry = t => DRY.includes(t);

// compound: [dry, light rain, heavy rain, wear per second]
Object.assign(TYRES, { Soft: [1.04, .66, .48, .9], Medium: [1, .66, .48, .55], Hard: [.97, .64, .46, .35],
  Intermediate: [.86, .98, .82, .6], Wet: [.76, .86, .97, .55] });

/* ---------- TRACK WETNESS ---------- */
let water = 0, usedRain = false;                  // 0 = bone dry, 1 = soaked
const ideal = () => water > .65 ? "Wet" : water > .2 ? "Intermediate" : "dry";
function curve(points) {                          // grip at the current wetness
  for (let i = 1; i < points.length; i++) {
    const [a, x] = points[i - 1], [b, y] = points[i];
    if (water <= b) return x + (y - x) * (water - a) / (b - a);
  }
}
function setGrip() {
  const slick = curve([[0, 1], [.2, .9], [.45, .74], [1, .45]]);
  const inter = curve([[0, .86], [.2, .93], [.45, .98], [.65, .93], [1, .8]]);
  const full = curve([[0, .76], [.45, .88], [.65, .93], [1, .97]]);
  const set = (name, g) => TYRES[name].splice(0, 3, g, g, g);
  set("Soft", slick * 1.04); set("Medium", slick); set("Hard", slick * .97);
  set("Intermediate", inter); set("Wet", full);
}

/* ---------- WEATHER ---------- */
let hot = false, rainRace = false, change = Infinity, startTyre = "Medium", stopsSeen = 0;
const baseReset = reset;
reset = function () {
  baseReset();
  const roll = Math.random();
  hot = roll < 0.35; rainRace = roll > 0.7;                  // 35% scorching, 35% mild, 30% rain
  window.sunny = hot;
  SKY[0] = hot ? "Scorching sun" : "Dry";
  weather = 0; nextWeather = Infinity; stopsSeen = 0;
  change = rainRace ? 1500 + Math.random() * 3000 : Infinity;
  if (!isDry(tyre)) tyre = "Medium";                          // every race starts on a dry track
  startTyre = tyre; water = 0; usedRain = false; setGrip();
  rivals.forEach(r => { r.tyre = any(DRY); r.called = -1; });
};

/* ---------- TYRES AND PIT STOPS ---------- */
const baseUpdate = update;
update = function () {
  baseUpdate();
  if (!started || wait || result) return;
  if (LIMIT - ticks > change) {                               // rain builds and clears one step at a time
    weather = weather === 1 ? any([0, 2]) : 1;
    change += 1800 + Math.random() * 2400;
  }
  const target = [0, .5, 1][weather];             // water builds fast, dries slowly
  water = target > water ? Math.min(target, water + 1 / 700) : Math.max(target, water - 1 / (hot ? 900 : 1500));
  setGrip();
  SKY[weather] = (weather ? ["", "Light rain", "Heavy rain"][weather] : hot ? "Scorching sun" : "Dry") +
    (ideal() === "Wet" ? " / soaked" : ideal() === "Intermediate" ? " / damp" : "");
  if (speed > 1 && !pit) {
    if (tyre === "Wet" && water < .65) wear = Math.min(100, wear + 1 / 60);
    if (water < .2 && !isDry(tyre)) wear = Math.min(100, wear + 2 / 60);   // rain tyres cook on dry road
    if (hot && isDry(tyre)) wear = Math.min(100, wear + 0.25 / 60);
  }
  if (stops > stopsSeen) {                                    // check what was fitted
    stopsSeen = stops;
    const auto = el("nexttyre").value === "Auto", want = ideal();
    if (auto && want !== "dry") tyre = want;
    else if ((auto && !isDry(tyre)) || (water < .1 && !isDry(tyre)) || (want === "Wet" && isDry(tyre)))
      tyre = want === "dry" ? any(DRY) : want;
    if (isDry(tyre) && !usedRain && tyre === startTyre) tyre = any(DRY.filter(t => t !== startTyre));   // two-compound rule
    note = "NEW " + tyre.toUpperCase() + " TYRES"; noteTime = 180;
  }
  if (!isDry(tyre)) usedRain = true;              // then the two-compound rule no longer applies
  rivals.forEach(r => {                                       // rivals box for the right tyre too
    const want = ideal(), ok = want === "dry" ? isDry(r.tyre) : r.tyre === want;
    if (!ok && !r.inPit && r.called !== want) {
      r.called = want; r.stops = 0; r.next = Math.floor(r.z / LAP) + 1;
    }
  });
};
const baseRivalFix = () => rivals.forEach(r => {
  if (!r.pit) return;
  if (ideal() !== "dry") r.tyre = ideal(); else if (!isDry(r.tyre)) r.tyre = any(DRY);
});
const fixedUpdate = update;
update = function () { fixedUpdate(); baseRivalFix(); };
const baseBox = callBox;
callBox = function () {                                       // extra stops are allowed
  if (stops >= need) need = stops + 1;
  baseBox();
};
const baseWatch = watch;
watch = function () {                                         // one compulsory stop, rain or not
  const before = need;
  baseWatch();
  if (need === 2 && before === 1) { need = 1; note = ""; noteTime = 0; }
};
const baseLog = log;
log = function (message, urgent) { if (!/stop twice/.test(message)) baseLog(message, urgent); };
const baseDraw = draw;
draw = function () {
  baseDraw();
  if (hot && !weather) box("rgba(255,160,30,.13)", 0, 0, 560, 300);   // heat haze
};

/* ---------- FRESH DRIVER LINES ---------- */
const VARIETY = {
  "He got past me. I need more speed!": ["He just drove past me.", "I had nothing there.", "GP2 engine. GP2!", "Where did he come from?"],
  "Yes! Got him!": ["That's how you do it!", "See you later!", "Clean move, yes!", "Who's next?"],
  "These tyres are gone!": ["The rears are finished.", "I'm sliding everywhere.", "Bono, my tyres are gone!", "No grip at all!"],
  "I've got damage!": ["Something feels broken.", "Check the car, please!", "That one hurt.", "Leave me alone, I know what I'm doing."],
  "I'm losing so much time!": ["Why am I so slow?", "Come on, come on!", "This pace is painful."],
  "Good job, guys!": ["Great stop, thank you!", "Lightning quick!", "Lovely work, team."]
};
const baseSay = say;
say = function (message, who) { baseSay(!who && VARIETY[message] ? any(VARIETY[message]) : message, who); };

/* ---------- ENGINEER CONVERSATIONS ---------- */
const panel = document.createElement("div");
panel.hidden = true;
panel.style.cssText = "position:absolute;left:14px;right:14px;top:14px;z-index:50;background:rgba(10,14,28,.92);border:3px solid #00D2BE;border-radius:14px;padding:10px;color:#fff;font-size:13px";
const frame = document.querySelector(".frame");
frame.style.position = "relative";
frame.append(panel);

const none = () => {};
const push = () => { turbo = Math.max(turbo, 150); wear = Math.min(100, wear + 8); };
const save = () => { wear = Math.max(0, wear - 8); };
const fit = t => () => { el("nexttyre").value = t; callBox(); };
const lines = (effect, ...pairs) => pairs.map(p => [p[0], effect, p[1]]);
const PUSH = lines(push, ["Hammer time!", "Push, push!"], ["I'm sending it.", "Keep it clean."], ["Give me everything.", "Full mode. Go."], ["I can go faster.", "Show me."]);
const CALM = lines(save, ["I'll manage the tyres.", "Smart driving."], ["Copy. Staying calm.", "Perfect."], ["Lift and coast, got it.", "Nice and smooth."], ["I'll wait for my moment.", "Good plan."]);
const CHAT = lines(none, ["Leave me alone, please.", "Okay, copy."], ["What's the gap?", "Check your mirror."], ["Are we checking?", "We are checking."],
  ["Friday, then Saturday, Sunday, what?", "Say again?"], ["My drink isn't working.", "Stay thirsty, sorry."], ["Is that all you've got?", "For now, yes."], ["Tell me something good.", "You're doing great."]);

const TOPICS = [
  { id: "damp", when: () => ideal() === "Intermediate" && tyre !== "Intermediate", ask: ["Track is damp. This is inter territory.", "Damp out there. Box for inters?", "Crossover time. Your call?"],
    opts: () => [["Box for inters.", fit("Intermediate"), "Copy, inters ready."], ["Stay out a bit longer.", none, "Risky, but okay."], any(CALM), any(CHAT)] },
  { id: "soaked", when: () => ideal() === "Wet" && tyre !== "Wet", ask: ["Standing water. We need full wets.", "It's soaked. Box for wets?"],
    opts: () => [["Box for full wets.", fit("Wet"), "Wets, copy."], ["My seat is full of water!", fit("Wet"), "Must be the water. Box."], any(CALM), any(CHAT)] },
  { id: "drying", when: () => ideal() === "dry" && !isDry(tyre), ask: ["Dry line is here. Time for slicks.", "Those rain tyres are overheating."],
    opts: () => [["Box for softs.", fit("Soft"), "Softs, copy."], ["Box for mediums.", fit("Medium"), "Mediums ready."], ["Box for hards.", fit("Hard"), "Hards, copy."], any(CHAT)] },
  { id: "stop", when: () => stops === 0 && lapsDone >= 1 && ideal() === "dry", ask: ["We still owe a pit stop. When?", "Pit window is open.", "Thinking about strategy. Box?"],
    opts: () => [...DRY.filter(t => t !== startTyre).map(t => ["Box now, " + t.toLowerCase() + "s.", fit(t), "Copy, box box."]), any(CALM), ["Not yet, stay out.", none, "Copy, staying out."]] },
  { id: "wear", when: () => wear > 45, ask: ["How are the tyres?", "Your wear numbers look high.", "Talk to me about grip."],
    opts: () => [["Box, they're gone.", fit("Auto"), "Copy, box this lap."], any(CALM), any(PUSH), any(CHAT)] },
  { id: "heat", when: () => hot, ask: ["It's scorching. Watch the temperatures.", "Track is boiling today.", "Heat is eating the rubber."],
    opts: () => [any(CALM), any(PUSH), ["It's so hot in here!", none, "We know. Hang in."], any(CHAT)] },
  { id: "behind", when: () => rivals.some(r => r.z < dist && dist - r.z < 250), ask: ["Car right behind.", "He's in your mirrors.", "Under attack now."],
    opts: () => [["I'll defend. Boost?", () => { cool = 0; }, "Boost ready."], any(PUSH), any(CALM), any(CHAT)] },
  { id: "ahead", when: () => rivals.some(r => r.z > dist && r.z - dist < 300), ask: ["Car ahead is catchable.", "You're closing on him.", "Go and get that one."],
    opts: () => [["I need the overtake button.", () => { cool = 0; }, "You've got it."], any(PUSH), any(CALM), any(CHAT)] },
  { id: "chat", when: () => true, ask: ["Radio check.", "How's the balance?", "Talk to me.", "All good in there?", "Anything you need?"],
    opts: () => [any(PUSH), any(CALM), ...[...CHAT].sort(() => Math.random() - 0.5).slice(0, 2)] }
];

let open = null, nextTalk = 0, timeout = 0, recent = [], lastAsk = "";
function close() { open = null; rate = 1; panel.hidden = true; road.style.filter = ""; clearTimeout(timeout); nextTalk = performance.now() + 18000; }
function choose(i) {
  if (!open || !open[i]) return;
  const [line, effect, answer] = open[i];
  close(); effect(); say(line);
  setTimeout(() => say(answer, "Engineer"), 1800);
}
function ask(topic) {
  lastAsk = any(topic.ask.filter(q => q !== lastAsk));
  recent = [topic.id, ...recent].slice(0, 3);
  open = topic.opts(); rate = 0.2; road.style.filter = "saturate(.45) brightness(.8)";
  const title = document.createElement("div");
  title.textContent = "🎧 ENGINEER: " + lastAsk;
  panel.replaceChildren(title, ...open.map((o, i) => {
    const b = document.createElement("button");
    b.textContent = (i + 1) + ". " + o[0];
    b.style.cssText = "margin:4px;padding:8px 10px;border-radius:10px;border:2px solid #E8D8B8;background:#FFF8E9;color:#17243A;cursor:pointer";
    b.onclick = () => choose(i);
    return b;
  }));
  panel.hidden = false;
  timeout = setTimeout(() => { close(); say(any(["No answer? Head down.", "Okay, focus on driving.", "I'll ask later."]), "Engineer"); }, 9000);
}
document.addEventListener("keydown", e => { if (open && "1234".includes(e.key)) choose(+e.key - 1); });
setInterval(() => {
  if (paused) return;
  if (!started || wait || result || inPit) { if (open) close(); nextTalk = performance.now() + 10000; return; }
  if (open || performance.now() < nextTalk) return;
  const fits = TOPICS.filter(t => t.when());
  ask(fits.find(t => !recent.includes(t.id)) || fits[fits.length - 1]);
}, 500);

/* ---------- DAMAGE, PIT STOPS, MORE FISH AND OBSTACLES ---------- */
let damage = 0, stopCount = 0, reward = false;
const LOSS = [0, .05, .07, .10];              // top speed lost after 0, 1, 2, 3 hits
const slowed = (v, hits, boosted, g) => Math.min(v, (boosted ? 20 : 12) * g * (1 - LOSS[Math.min(hits, 3)]));
const reset2 = reset;
reset = function () {
  reset2();
  damage = stopCount = 0; reward = false;
  hazards = Array.from({ length: 75 }, (_, i) => {
    const lane = any(LANES) * 0.8;
    return { z: 1400 + i * 1040, lane, base: lane, kind: i % 5 === 4 ? 2 : i % 2 };
  });
  orbs = Array.from({ length: 24 }, (_, i) => ({ z: 2000 + i * 3200, lane: any(LANES) }));
};
const update2 = update;
update = function () {
  hearts = 3;
  update2();
  if (!started || wait || result) return;
  if (hearts < 3) damage++;                                   // lose a tyre icon, no forced stop
  if (stops > stopCount) { stopCount = stops; damage = 0; reward = true; }   // new tyres
  if (reward && !pit && !inPit) { reward = false; turbo = 300; }              // pit power-up
  hearts = Math.max(0, 3 - damage);
  if (damage && !inPit) speed = slowed(speed, damage, boostTime || turbo, grip(tyre, wear));
  if (wear > 70 && !boxNext && !inPit && lapsDone + 1 < LAPS) callBox();
  rivals.forEach(r => {
    if (r.pit) { r.boxing = false; r.dmg = 0; r.boost = 300; return; }
    if (r.safe === 90) r.dmg = (r.dmg || 0) + 1;              // rivals follow the same rule
    if (r.dmg && !r.inPit) r.v = slowed(r.v, r.dmg, r.boost, grip(r.tyre, r.wear || 0));
    if (!r.boxing && !r.inPit && r.wear > 70) {
      r.boxing = true; r.stops = 0; r.next = Math.floor(r.z / LAP) + 1;
    }
  });
};

/* ---------- PAUSE AND RESUME ---------- */
let paused = false;
const pauseButton = document.createElement("button");
document.querySelector(".pad").append(pauseButton);
function setPause(on) {
  if (on && (!started || result)) return;
  if (on && open) close();
  paused = on; rate = on ? 0 : 1;
  for (const k in keys) keys[k] = false;
  aim = null;
  road.style.filter = on ? "brightness(.5)" : "";
  pauseButton.textContent = on ? "[Esc] Resume" : "[Esc] Pause";
}
setPause(false);
pauseButton.onclick = () => { setPause(!paused); pauseButton.blur(); };
document.addEventListener("keydown", e => { if (e.key === "Escape" && !e.repeat) setPause(!paused); });
const boostNow = useBoost;
useBoost = () => { if (!paused) boostNow(); };
el("boost").onclick = useBoost;
const reset3 = reset;
reset = function () { setPause(false); reset3(); };
reset();