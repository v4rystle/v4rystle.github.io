// ========== 1. SETTINGS ==========
const $ = id => document.getElementById(id);
const screen = $("c").getContext("2d");
// HD: draw with more pixels, sized to your screen (3x to 4x)
const HD = Math.max(3, Math.min(4, Math.ceil(1000 * devicePixelRatio / 560)));
$("c").width = 560 * HD; $("c").height = 300 * HD;
screen.scale(HD, HD);
["preview", "podium"].forEach(id => {
  const c = $(id); c.width *= 2; c.height *= 2; c.getContext("2d").scale(2, 2);
});
let g = screen;
const LAPS = 5, LAP = 8000, LANES = [-0.7, -0.23, 0.23, 0.7];
const CATS = [
  ["Black","#D90429","#2B2B33","#FFD60A","Ferrari"],
  ["Gray","#A7B0BA","#9CA3AF","#00D2BE","Mercedes"],
  ["Orange","#FF8700","#F4A259","#1E90FF","McLaren"],
  ["Tabby","#1B2A6B","#A1887F","#E10600","Red Bull"],
  ["Calico","#FFFFFF","#FFF8F0","#0066B1","Williams"],
  ["Tuxedo","#00594F","#2B2B33","#CEDC00","Aston Martin"],
  ["White","#0090FF","#FFFFFF","#FF5FA2","Alpine"],
  ["Siamese","#2B2D33","#F3E5C8","#F50537","Audi"]
];
const WEATHER = ["Dry", "Damp", "Rain", "Too hot"];
let me = 0, cars = [], hazards = [], fish = [], you, weather, changeAt, time, lights, racing = false;
let paused = false, changed = false, order = [], confetti = [], note = "", noteTime = 0;
let keys = {}, lastPlace = 1;

// ========== 2. DRAWING TOOLS ==========
function box(color, x, y, w, h) { g.fillStyle = color; g.fillRect(x, y, w, h); }
function poly(color, ...p) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.fill();
}
function oval(x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, 7);
  g.fill();
}
function text(s, x, y, size = 12, color = "#fff") {
  g.fillStyle = color;
  g.textAlign = "center";
  g.font = "bold " + size + "px monospace";
  g.fillText(s, x, y);
}
function car(x, y, s, type, tilt, paint, trim, lid) {
  const [name, livery, fur, accent] = CATS[type];
  const body = paint || livery, second = trim || accent, hat = lid || livery;
  oval(x, y + 3 * s, 40 * s, 7 * s, "rgba(0,0,0,.45)");
  g.save();
  g.translate(x, y); g.scale(s, s); g.rotate(tilt);
  box(second, -38, -36, 76, 6);
  box(body, -28, -34, 4, 14); box(body, 24, -34, 4, 14);
  oval(-31, -9, 9, 13, "#0B0B0F"); oval(31, -9, 9, 13, "#0B0B0F");
  const ear = name === "Siamese" ? "#6D4C41" : name === "Calico" ? "#F4A259" : fur;
  poly(ear, -19, -50, -17, -71, -3, -58);
  poly(ear, 19, -50, 17, -71, 3, -58);
  poly("#F9A8D4", -15, -54, -15, -65, -7, -58);
  poly("#F9A8D4", 15, -54, 15, -65, 7, -58);
  oval(0, -43, 22, 19, fur);
  if (name === "Orange" || name === "Tabby")
    [-8, -1.5, 5].forEach(i => box(name === "Orange" ? "#C96F24" : "#4E342E", i, -40, 3, 4));
  if (name === "Calico") { oval(-12, -43, 8, 8, "#F4A259"); oval(12, -40, 8, 9, "#2B2B33"); }
  if (name === "Tuxedo") oval(0, -33, 13, 9, "#fff");
  if (name === "Siamese") oval(0, -41, 13, 12, "#6D4C41");
  [-8, 8].forEach(e => {
    oval(e, -44, 5, 6, name === "Siamese" ? "#60A5FA" : "#A3D977");
    oval(e, -44, 3, 4.5, "#17243A");
    oval(e + 1, -46, 1.3, 1.5, "#fff");
  });
  oval(0, -34, 9, 7, "#FFF8E9");
  oval(0, -37, 2.5, 2, "#E5698F");
  oval(0, -32, 4, 2.5, "#7A1F35");
  g.fillStyle = hat;
  g.beginPath(); g.ellipse(0, -51, 22, 15, 0, Math.PI, 0); g.fill();
  box(hat, -23, -53, 6, 20); box(hat, 17, -53, 6, 20);
  box(second, -3, -66, 6, 13);
  box("#111827", -19, -53, 38, 4);
  g.fillStyle = body;
  g.beginPath(); g.roundRect(-30, -27, 60, 24, 11); g.fill();
  box(second, -23, -24, 46, 4); box(second, -5, -24, 10, 21); box(second, -40, -5, 80, 5);
  box("#FF3B3B", -23, -13, 8, 4); box("#FF3B3B", 15, -13, 8, 4);
  g.restore();
}
const drawCat = (x, y, size, c) => car(x, y, size, c.type, 0, c.body, c.trim, c.helmet);

// ========== 3. RADIO ==========
let popMsg = null;
const driverName = () => $("player").value.trim() || "Player";
const RADIO = {
  pit: ["ENGINEER", "Box, box!"],
  start: ["COMMENTATOR", "Lights out away we go!"],
  lead: ["ENGINEER", "Get in there!!"],
  offtrack: ["ENGINEER", "Stay out, Stay out"],
  response: ["DRIVER", "Copy,mate"],
  boost: ["ENGINEER", "Hammer time!"],
  damage: ["DRIVER", "Bono, my tyres are gone!"],
  overtake: ["DRIVER", "What the hell is that?"],
  p1: ["DRIVER", "Simply lovely!"],
  p2: ["DRIVER", "Thanks guys, let's do better."],
  p3: ["ENGINEER", "Well done, but we've got work to do."],
  p4: ["ENGINEER", "Tough one. Heads up, we go again."]
};
// "reply" is an optional second message shown after the first
function say(key, reply) {
  const [who, message] = RADIO[key];
  popMsg = {
    who: who === "DRIVER" ? driverName().toUpperCase() : who,
    message, reply,
    until: performance.now() + (reply ? 2000 : 3500)
  };
}
function popup() {
  if (popMsg?.reply && performance.now() > popMsg.until) say(popMsg.reply);
  if (!popMsg || performance.now() > popMsg.until) return;
  const lines = [""];
  popMsg.message.split(" ").forEach(w => {
    if ((lines[lines.length - 1] + w).length > 23) lines.push("");
    lines[lines.length - 1] += w + " ";
  });
  const colour = $("body").value;
  box("rgba(0,0,0,.85)", 6, 170, 170, 48 + lines.length * 14);
  box(colour, 6, 170, 170, 5);
  text(popMsg.who + " RADIO", 91, 190, 12);
  for (let i = 0; i < 22; i++) {
    const h = 3 + Math.abs(Math.sin(performance.now() / 90 + i * 1.7)) * 11;
    box(colour, 26 + i * 6, 202 - h / 2, 3, h);
  }
  lines.forEach((l, i) => text(
    (i === 0 ? '"' : "") + l.trim() + (i === lines.length - 1 ? '"' : ""),
    91, 223 + i * 14, 11));
}

// ========== 4. START A RACE ==========
function look(i) {
  return { type: i, name: CATS[i][0], body: CATS[i][1], trim: CATS[i][3], helmet: CATS[i][1] };
}
function newCar(c, lane) {
  return { c, lane, to: lane, z: 0, speed: 0, damaged: false, boost: 0, wait: 0, stop: 0,
    fit: 0, box: false, pen: 0, hits: 0, stops: 0, missed: false, marks: [],
    glide: 0, safe: 0, bump: 0, off: 0, total: 0 };
}
function reset() {
  you = newCar({ ...look(me), body: $("body").value, trim: $("trim").value,
    helmet: $("helmet").value }, -0.23);
  const others = CATS.map((c, i) => i).filter(i => i !== me).sort(() => Math.random() - 0.5);
  cars = [you, ...[-0.7, 0.23, 0.7].map((lane, i) => newCar(look(others[i]), lane))];
  hazards = []; fish = []; confetti = [];
  const randomLane = () => LANES[Math.floor(Math.random() * 4)];
  for (let z = 1500; z < LAPS * LAP; z += 900) {
    const lane = randomLane();
    hazards.push({ z, lane, base: lane, kind: hazards.length % 3,
      miss: [0, 1, 2, 3].map(() => Math.random() < 0.2) });
  }
  for (let z = 2800; z < LAPS * LAP; z += 5200) fish.push({ z, lane: randomLane() });
  weather = 0; time = 0; lights = 360; changed = false; keys = {};
  popMsg = null; paused = false; noteTime = 0; lastPlace = 1;
  changeAt = Math.random() < 0.5 ? 900 + Math.floor(Math.random() * 900) : -1;
  $("pause").textContent = "[Esc] Pause";
}

// ========== 5. GAME RULES ==========
function warn(message) { note = message; noteTime = 120; }
function penalty(car, seconds) {
  car.pen += seconds;
  warn((car === you ? "YOU" : car.c.name) + " +" + seconds + "s PENALTY");
}
const near = (a, b, length, width) =>
  Math.abs(a.z - b.z) < length && Math.abs(a.lane - b.lane) < width;

function update() {
  if (!racing || paused) return;
  // STARTING LIGHTS AND COMMENTARY
  if (lights > 0) {
    lights--;
    if (lights === 0) say("start");
    return;
  }
  time++;
  if (noteTime) noteTime--;
  if (time === changeAt) {
    const NEXT = [[1, 3], [0, 2], [1], [0]];
    weather = NEXT[weather][Math.floor(Math.random() * NEXT[weather].length)];
    changed = true;
    changeAt = time < 1600 && Math.random() < 0.5 ? time + 900 : -1;
    say("pit", "response");
    warn(WEATHER[weather].toUpperCase() + ": PIT NOW");
  }
  hazards.forEach((h, i) => {
    if (h.kind === 2) h.lane = h.base + Math.sin(time / 35 + i) * 0.18;
  });
  if (aim !== null) {
    you.glide += (aim - you.glide) * 0.28;
    you.lane += (you.glide - you.lane) * 0.22;
  } else you.glide = you.lane;
  if (keys.left) you.lane -= 0.034;
  if (keys.right) you.lane += 0.034;
  you.lane = Math.max(-1.25, Math.min(1.25, you.lane));

  cars.forEach(car => {
    if (car !== you) {
      if (car.fit !== weather || car.damaged) car.box = true;
      if (!car.wait && Math.random() < 0.02) { car.boost = 480; car.wait = 720; }
      const blocked = l => hazards.some(h =>
        !h.miss[cars.indexOf(car)] && h.z > car.z && h.z - car.z < 340 &&
        Math.abs(h.lane - l) < 0.25);
      if (blocked(car.to)) car.to = LANES.find(l => !blocked(l)) ?? car.to;
      car.lane += (car.to - car.lane) * 0.07;
    }
    if (car.total) { car.z += car.speed; return; }
    if (car.safe) car.safe--;
    if (car.bump) car.bump--;
    if (car.wait) car.wait--;
    if (car.stop) { car.stop--; car.speed = 0; return; }
    let top = 16;
    if (car.fit !== weather) top *= 0.75;
    if (car.damaged) top *= 0.6;
    if (car === you && keys.down) top = 7;
    if (car.boost) { top = 23; car.boost--; }
    car.overtake = car.z > LAP && cars.some(o => o.z > car.z && o.z - car.z < 960);
    if (car.overtake && top < 23) top += 1.1;
    if (Math.abs(car.lane) > 1) {
      top *= 0.7;
      if (++car.off === 15) penalty(car, 3);
      if (car === you && car.off === 1) say("offtrack");
    } else car.off = 0;
    car.speed += (top - car.speed) * 0.07;
    const lap = Math.floor(car.z / LAP);
    car.z += car.speed;
    const mark = Math.floor(car.z / 500);
    if (car.marks[mark] === undefined) car.marks[mark] = time;
    if (car.box && Math.floor(car.z / LAP) > lap && car.z < LAPS * LAP) {
      car.box = false; car.stop = 150; car.damaged = false; car.fit = weather; car.stops++;
    }
    if (!car.safe && hazards.some(h => near(h, car, 14, 0.22))) {
      car.damaged = true; car.speed *= 0.5; car.boost = 0; car.safe = 90;
      if (car === you) say("damage");
    }
    fish = fish.filter(f => {
      if (!near(f, car, 16, 0.3)) return true;
      car.boost = 480;
      return false;
    });
    if (car.z >= LAPS * LAP && !car.total) car.total = time;
  });

  cars.slice(1).forEach(other => {
    if (you.total || you.stop || other.stop || you.bump || !near(you, other, 16, 0.28)) return;
    const steering = keys.left ? -1 : keys.right ? 1 : 0;
    const myFault = Math.abs(you.z - other.z) > 6
      ? you.z < other.z
      : steering === Math.sign(other.lane - you.lane);
    const guilty = myFault ? you : other;
    guilty.hits++;
    penalty(guilty, guilty.hits === 1 ? 3 : guilty.hits === 2 ? 5 : 10);
    you.bump = 120;
    you.lane -= Math.sign(other.lane - you.lane || 1) * 0.15;
  });

  // RADIO WHEN POSITIONS CHANGE
  const place = 1 + cars.filter(c => c.z > you.z).length;
  if (you.stop) lastPlace = place;
  else if (time > 240 && !you.total && (!popMsg || performance.now() > popMsg.until)) {
    if (place === 1 && lastPlace > 1) say("lead");
    else if (place > lastPlace) say("overtake");
    lastPlace = place;
  }
  if (cars.every(car => car.total)) finish();
}

function finish() {
  racing = false;
  cars.forEach(car => {
    car.total = car.total || time + (LAPS * LAP - car.z) / 11;
    car.missed = car.fit !== weather || (changed && car.stops === 0);
    car.total += car.pen * 60 + (car.missed ? 30 * 60 : 0);
  });
  order = [...cars].sort((a, b) => a.total - b.total);
  const place = order.indexOf(you) + 1;
  say("p" + place);
  $("verdict").textContent =
    "P" + place + ": " + RADIO["p" + place][1] + (place === 1 ? " 🏆" : "");
  $("final").replaceChildren(...order.map(car => {
    const li = document.createElement("li");
    li.textContent = car.c.name + (car === you ? " (you) " : " ") + clock(car.total) +
      (car.pen ? " (+" + car.pen + "s penalty)" : "") +
      (car.missed ? " (+30s no pit)" : "");
    return li;
  }));
  if (order[0] === you) {
    confetti = Array.from({ length: 160 }, () => ({
      x: Math.random() * 800, y: -Math.random() * 440, v: 2 + Math.random() * 3,
      color: ["#FF4D6D", "#FFD23F", "#4DEEEA", "#A3E635", "#C084FC"][Math.floor(Math.random() * 5)]
    }));
  }
  saveTime(you.total);
  $("results").hidden = false;
}

function drawPodium() {
  g = $("podium").getContext("2d");
  g.clearRect(0, 0, 800, 440);
  [[300, 170, "#FFD23F"], [100, 130, "#CBD5E1"], [500, 100, "#D08C4E"], [700, 60, "#765548"]]
    .forEach(([x, h, colour], i) => {
      box(colour, x - 90, 440 - h, 180, h);
      text("P" + (i + 1), x, 440 - h / 2 + 12, 34, "#17243A");
      drawCat(x, 430 - h, 1.9, order[i].c);
    });
  confetti.forEach(c => {
    c.y = c.y > 440 ? -10 : c.y + c.v;
    box(c.color, c.x, c.y, 8, 12);
  });
  g = screen;
}

function clock(frames) {
  const ms = Math.round(frames * 1000 / 60);
  return Math.floor(ms / 60000) + ":" + ((ms % 60000) / 1000).toFixed(3).padStart(6, "0");
}

// ========== 6. DRAW THE RACE ==========
let dist = 0;
const elev = z => 75 * Math.sin(z / 650) * Math.min(1, Math.max(0, z - 300) / 900);

function view(d) {
  const t = 100 / (Math.max(d, -50) + 100);
  return {
    t,
    y: 110 + 175 * t - (elev(dist + d) - elev(dist)) * t * 2.6,
    half: 232 * t,
    mid: 280 - you.lane * 0.5 * 232 * t
  };
}

function building(k, side) {
  const d = k * 90 - dist;
  if (d < -40) return;
  const n = view(d), f = view(d + 70);
  const seed = Math.abs((k * 57 + side * 23) % 11);
  const h = 170 + seed * 22;
  const a = n.mid + side * n.half * 2.15;
  const b = f.mid + side * f.half * 2.15;
  const out = a + side * n.half * 0.9;
  poly(["#1B2142", "#262052", "#17304A"][seed % 3],
    a, n.y, a, n.y - h * n.t, b, f.y - h * f.t, b, f.y);
  poly("#0F1330", a, n.y, a, n.y - h * n.t, out, n.y - h * n.t, out, n.y);
  const x = (a + out) / 2;
  const neon = ["#FF4D9D", "#4DEEEA", "#FFD23F", "#A78BFA"][seed % 4];
  for (let r = 1; r < 7; r++)
    box(r % 2 ? "#FFD873" : "#7DD3FC", x - 24 * n.t, n.y - h * n.t * r / 9, 48 * n.t, 7 * n.t);
  box(neon, Math.min(a, out), n.y - h * n.t, Math.abs(out - a), 3 * n.t);
  for (let r = 1; r < 8; r++) {
    for (let c = 1; c < 4; c++) {
      if ((r * 3 + c + seed) % 4 === 0) continue;
      const u = c / 4;
      const low = n.y + (f.y - n.y) * u;
      const high = (n.y - h * n.t) * (1 - u) + (f.y - h * f.t) * u;
      box((r + c + seed) % 5 ? "#FFD873" : "#7DD3FC",
        a + (b - a) * u - 2 * n.t, high + (low - high) * r / 8, 4 * n.t, 8 * n.t);
    }
  }
  const lx = n.mid + side * n.half * (side > 0 ? 2.05 : 1.15);
  box("#555B70", lx - 2 * n.t, n.y - 110 * n.t, 4 * n.t, 110 * n.t);
  oval(lx, n.y - 110 * n.t, 18 * n.t, 18 * n.t, "rgba(255,220,130,.35)");
  oval(lx, n.y - 110 * n.t, 6 * n.t, 6 * n.t, "#FFE9A8");
  text(["MEOW", "TUNA", "PURR", "MILK"][seed % 4], x, n.y - (h - 30) * n.t, 19 * n.t, neon);
}

function stand(k, side) {
  const d = k * 90 - dist;
  if (d < -40) return;
  const n = view(d), f = view(d + 70);
  const w = side * n.half;
  const a = n.mid + side * n.half * 2.15;
  const b = f.mid + side * f.half * 2.15;
  poly("#64748B", a, n.y, b, f.y, b, f.y - 120 * f.t, a, n.y - 120 * n.t);
  poly("#475569", a, n.y, a, n.y - 140 * n.t, a + w, n.y - 170 * n.t, a + w, n.y);
  const colours = ["#FF4D6D", "#FFD23F", "#4DEEEA", "#fff", "#A3E635"];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 6; c++) {
      const hop = Math.max(0, Math.sin(performance.now() / 130 + k + r + c * 2)) * 6 * n.t;
      oval(a + w * (c + 0.5) / 6, n.y - (25 + r * 30) * n.t - hop,
        6 * n.t, 8 * n.t, colours[(r + c + Math.abs(k)) % 5]);
    }
  }
  if (k % 3 === 0) {
    box("#D90429", Math.min(a, a + w), n.y - 205 * n.t, n.half, 30 * n.t);
    text(["GO CATS!", "PURR POWER", "VROOM"][Math.abs(k / 3) % 3],
      a + w / 2, n.y - 183 * n.t, 20 * n.t, "#fff");
  }
}

// Grand Prix Circuit: grandstand with roof and safety barrier
function gpStand(k, side) {
  const d = k * 90 - dist;
  if (d < -40) return;
  stand(k, side);
  const n = view(d), f = view(d + 70);
  const a = n.mid + side * n.half * 2.15, w = side * n.half;
  box("#CBD5E1", a, n.y - 165 * n.t, 4 * n.t, 165 * n.t);
  box("#CBD5E1", a + w, n.y - 195 * n.t, 4 * n.t, 195 * n.t);
  poly(k % 2 ? "#E10600" : "#F8FAFC",
    a, n.y - 150 * n.t, a + w, n.y - 180 * n.t,
    a + w, n.y - 195 * n.t, a, n.y - 165 * n.t);
  const x = n.mid + side * n.half * 1.4, x2 = f.mid + side * f.half * 1.4;
  poly(k % 2 ? "#1D4ED8" : "#E5E7EB",
    x, n.y, x2, f.y, x2, f.y - 22 * f.t, x, n.y - 22 * n.t);
}

function draw() {
  const track = $("track").value;
  dist = you.z;
  const day = Math.min(1, Math.max(0, time - 300) / 3600);
  const mix = (a, b) =>
    "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * day)).join(",") + ")";
  const sky = g.createLinearGradient(0, 0, 0, 110);
  sky.addColorStop(0, mix([5, 7, 32], [96, 178, 255]));
  sky.addColorStop(1, mix([75, 42, 107], [255, 221, 170]));
  box(sky, 0, 0, 560, 300);
  g.globalAlpha = 1 - day;
  for (let i = 0; i < 40; i++) oval((i * 97) % 560, (i * 37) % 70, 0.7, 0.7, "#fff");
  g.globalAlpha = 1;
  oval(500, 70 - 45 * Math.abs(day - 0.5) * 2, 13, 13, day < 0.5 ? "#FFF5D6" : "#FFC93C");
  if (track === "0") {
    for (let i = 0; i < 22; i++) {
      const h = 20 + (i * 31) % 45;
      box("#10132E", i * 26, 110 - h, 23, h + 10);
      for (let y = 115 - h; y < 107; y += 9) box("#FFD873", i * 26 + 5 + (y % 2) * 8, y, 3, 3);
    }
  }
  box(track === "0" ? "#14162B" : "#2F7D32", 0, 110, 560, 190);

  const from = Math.floor(dist / 20) - 2;
  for (let i = from + 80; i >= from; i--) {
    const n = view(i * 20 - dist);
    const f = view(i * 20 + 20 - dist);
    const alt = i % 4 < 2;
    const stripe = (colour, l, r) => poly(colour,
      f.mid + l * f.half, f.y, f.mid + r * f.half, f.y,
      n.mid + r * n.half, n.y + 0.6, n.mid + l * n.half, n.y + 0.6);
    const ground = track === "0"
      ? (alt ? "#14162B" : "#191C35")
      : (alt ? "#2F7D32" : "#2A7030");
    poly(ground, 0, f.y, 560, f.y, 560, n.y + 1, 0, n.y + 1);
    stripe(track === "2" ? (alt ? "#E10600" : "#fff") : (alt ? "#FFC300" : "#222"), -1.07, 1.07);
    stripe(alt ? "#2F3242" : "#34374A", -1, 1);
    if (alt) [-0.48, 0, 0.48].forEach(l => stripe("#E8E8E8", l - 0.012, l + 0.012));
  }

  const first = Math.floor(dist / 90);
  const side = track === "0" ? building : track === "2" ? gpStand : stand;
  for (let k = first + 14; k >= first; k--) { side(k, -1); side(k, 1); }

  const gap = LAP - (dist % LAP);
  if (dist > 500 && gap < 900) {
    const v = view(gap);
    for (let i = 0; i < 16; i++)
      box(i % 2 ? "#fff" : "#000", v.mid - v.half + i * v.half / 8, v.y - 8 * v.t,
        v.half / 8, 16 * v.t);
  }
  const ahead = (z, paint) => {
    const d = z - dist;
    if (d > 0 && d < 900) paint(view(d));
  };
  fish.forEach(f => ahead(f.z, v => {
    const x = v.mid + f.lane * v.half, y = v.y - 20 * v.t, k = v.t;
    oval(x, y, 24 * k, 24 * k, "rgba(77,238,234,.25)");
    poly("#1FB6D9", x + 9 * k, y, x + 24 * k, y - 11 * k, x + 24 * k, y + 11 * k);
    oval(x - 3 * k, y, 17 * k, 10 * k, "#4DEEEA");
  }));
  hazards.forEach(h => ahead(h.z, v => {
    const x = v.mid + h.lane * v.half, k = v.t;
    if (h.kind === 2) {
      oval(x, v.y - 10 * k, 32 * k, 14 * k, "#111827");
      oval(x, v.y - 15 * k, 27 * k, 10 * k, "#9CA3AF");
      oval(x, v.y - 17 * k, 6 * k, 4 * k, "#FF3B3B");
    } else if (h.kind === 1) {
      oval(x, v.y, 30 * k, 10 * k, "#3B82F6");
      oval(x - 8 * k, v.y - 3 * k, 10 * k, 3 * k, "#BFDBFE");
    } else {
      oval(x, v.y - 9 * k, 30 * k, 10 * k, "#2F9E44");
      [-14, 0, 14].forEach(i => oval(x + i * k, v.y - 11 * k, 2 * k, 2 * k, "#D8F5A2"));
    }
  }));
  [...cars].sort((a, b) => b.z - a.z).forEach(car => {
    const far = car === you ? 0 : car.z - you.z;
    g.globalAlpha = car.safe % 12 > 6 ? 0.35 : 1;
    if (far > -30 && far < 900) {
      const v = view(far);
      drawCat(v.mid + car.lane * v.half, v.y, 1.1 * v.t, car.c);
    }
    g.globalAlpha = 1;
  });
  if (weather === 1 || weather === 2) {
    for (let i = 0; i < weather * 50; i++)
      box("#c8e1ff88", (i * 137) % 560, (i * 71 + performance.now() / 2) % 300, 1, 10);
  }
  if (weather === 3) box("rgba(255,150,30,.15)", 0, 0, 560, 300);

  tower(); mirror(); popup();
  text(WEATHER[weather] + (you.fit !== weather ? " - PIT!" : "") +
    (you.damaged ? " - DAMAGED" : ""), 290, 20, 11, "#FFD23F");
  if (noteTime) text("⚠ " + note, 280, 125, 14, "#FFD23F");
  if (you.box) text("BOX THIS LAP", 280, 60, 14, "#FFD23F");
  if (you.stop) {
    [170, 215, 345, 390].forEach(x => {
      box("#F97316", x - 10, 250, 20, 30);
      oval(x, 243, 10, 10, "#FFF8E9");
      oval(x, 282, 11, 11, "#0B0B0F");
    });
    text("PIT STOP " + (you.stop / 60).toFixed(1) + "s", 280, 150, 22, "#4DEEEA");
  }
  if (lights > 0) {
    for (let i = 0; i < 5; i++) {
      oval(208 + i * 36, 70, 15, 15, "#111827");
      oval(208 + i * 36, 70, 10, 10, i < (360 - lights) / 60 ? "#FF1E1E" : "#3F3F46");
    }
  }
}

function tower() {
  const field = [...cars].sort((a, b) => (a.total || 1e9) - (b.total || 1e9) || b.z - a.z);
  box("rgba(0,0,0,.7)", 4, 6, 168, 160);
  box("#E10600", 4, 6, 168, 18);
  text("LAP " + Math.min(LAPS, Math.floor(you.z / LAP) + 1) + "/" + LAPS, 88, 20, 12);
  field.forEach((car, i) => {
    const y = 40 + i * 18;
    if (car === you) box("rgba(255,255,255,.18)", 4, y - 13, 168, 18);
    box(car.c.body, 22, y - 10, 4, 12);
    text(i + 1, 13, y);
    text(car.c.name.slice(0, 3).toUpperCase(), 45, y);
    const gap = (field[0].z - car.z) / 960;
    text(car.total ? clock(car.total) : car.stop ? "PIT" : i === 0 ? "Leader" : "+" + gap.toFixed(3),
      100, y, 11);
    if (car.pen) text("+" + car.pen + "s", 152, y, 11, "#FFD23F");
  });
  text(Math.round(you.speed * 22) + " km/h", 45, 122);
  text(you.boost ? "Boost " + Math.ceil(you.boost / 60) + "s" :
    you.wait ? "Refill " + Math.ceil(you.wait / 60) + "s" : "READY", 123, 122, 12, "#4DEEEA");
  text("Your penalty +" + you.pen + "s", 88, 148, 11, "#FFD23F");
  if (you.overtake) text("OVERTAKE MODE", 88, 135, 11, "#A3E635");
}

function mirror() {
  const back = cars.filter(c => c !== you && c.z < you.z).sort((a, b) => a.z - b.z);
  g.save();
  g.beginPath(); g.roundRect(416, 6, 138, 74, 10);
  g.fillStyle = "#111827"; g.fill(); g.clip();
  back.forEach(c =>
    drawCat(485 + c.lane * 52, 66, Math.max(0.22, 0.55 - (you.z - c.z) / 2000), c.c));
  const closest = back[back.length - 1];
  text(closest ? closest.c.name + " " + ((you.z - closest.z) / 960).toFixed(1) + "s" : "Clear behind",
    485, 19, 11);
  g.restore();
  g.strokeStyle = "#E8D8B8"; g.lineWidth = 2;
  g.beginPath(); g.roundRect(416, 6, 138, 74, 10); g.stroke();
}

// ========== 7. GARAGE AND CONTROLS ==========
function preview() {
  g = $("preview").getContext("2d");
  g.clearRect(0, 0, 600, 400);
  car(300, 340, 4.2, me, 0, $("body").value, $("trim").value, $("helmet").value);
  g = screen;
}
function applyTeam(team) {
  const mine = CATS[me];
  const other = CATS.find(c => c[4] === team);
  [1, 3, 4].forEach(i => [mine[i], other[i]] = [other[i], mine[i]]);
  $("body").value = $("helmet").value = mine[1].toLowerCase();
  $("trim").value = mine[3].toLowerCase();
  $("who").textContent = mine[0] + " cat, " + mine[4];
  preview();
  reset();
}
function pick(step) {
  me = (me + step + CATS.length) % CATS.length;
  $("body").value = $("helmet").value = CATS[me][1].toLowerCase();
  $("trim").value = CATS[me][3].toLowerCase();
  applyTeam($("team").value);
}
const useBoost = () => {
  if (racing && !paused && !lights && !you.wait && !you.stop) {
    you.boost = 480;
    you.wait = 960;
    say("boost");
  }
};
const callPit = () => {
  if (racing && !paused) {
    you.box = true;
    say("pit", "response");
  }
};
function start() {
  reset();
  racing = true;
  $("garage").hidden = true;
  $("results").hidden = true;
}
function toGarage() {
  reset();
  racing = false;
  $("results").hidden = true;
  $("garage").hidden = false;
}
function pause() {
  if (!racing) return;
  paused = !paused;
  keys = {};
  aim = null;
  $("pause").textContent = paused ? "[Esc] Resume" : "[Esc] Pause";
}
const click = (id, action) => $(id).onclick = () => { action(); $(id).blur(); };
click("prev", () => pick(-1));
click("next", () => pick(1));
click("start", start);
click("again", toGarage);
click("rematch", start);
click("boost", useBoost);
click("pit", callPit);
click("pause", pause);
click("restart", () => { if (racing) start(); });
click("home", toGarage);
["body", "trim", "helmet"].forEach(id => $(id).oninput = preview);

document.onkeydown = e => {
  if (e.target.tagName === "INPUT") return;
  if (e.key === "ArrowLeft") { keys.left = true; aim = null; }
  if (e.key === "ArrowRight") { keys.right = true; aim = null; }
  if (e.key === "ArrowUp") { e.preventDefault(); keys.up = true; }
  if (e.key === "ArrowDown") { e.preventDefault(); keys.down = true; }
  if (e.key === " ") { e.preventDefault(); useBoost(); }
  if (e.key === "Escape") pause();
  if (e.key.toLowerCase() === "p") callPit();
  if (e.key.toLowerCase() === "r" && racing) start();
};
document.onkeyup = e => {
  if (e.key === "ArrowUp") keys.up = false;
  if (e.key === "ArrowDown") keys.down = false;
  if (e.key === "ArrowLeft") keys.left = false;
  if (e.key === "ArrowRight") keys.right = false;
};

// ========== 8. TOUCHPAD AND GAME LOOP ==========
let aim = null;
const road = $("c");
function point(e) {
  if (paused) return;
  const r = road.getBoundingClientRect();
  aim = Math.max(-1.25, Math.min(1.25, ((e.clientX - r.left) / r.width * 560 - 280) / 116));
}
road.onpointermove = point;
road.onpointerdown = e => {
  point(e);
  if (e.pointerType === "mouse") useBoost();
};
road.onpointercancel = () => aim = null;

const STEP = 1000 / 60;
let last = performance.now(), saved = 0;
function remember() {
  cars.forEach(c => { c.pz = c.z; c.pl = c.lane; });
}
function drawSmooth(t) {
  const real = cars.map(c => [c.z, c.lane]);
  cars.forEach(c => {
    if (c.pz === undefined) return;
    c.z = c.pz + (c.z - c.pz) * t;
    c.lane = c.pl + (c.lane - c.pl) * t;
  });
  draw();
  cars.forEach((c, i) => [c.z, c.lane] = real[i]);
}
let best = 0;
try { best = Number(localStorage.getItem("cometBest")) || 0; } catch (e) {}
function scoreBoxes() {
  const score = Math.max(0, Math.floor(you.z / 10) - you.pen * 100);
  if (racing && score > best) {
    best = score;
    try { localStorage.setItem("cometBest", best); } catch (e) {}
  }
  $("score").textContent = score;
  $("best").textContent = best;
  $("timer").textContent = clock(you.total || time);
}
function loop(now) {
  saved += Math.min(100, now - last);
  last = now;
  if (racing && !paused && you.total)
    while (racing) update();
  while (saved >= STEP) {
    remember();
    update();
    saved -= STEP;
  }
  drawSmooth(saved / STEP);
  scoreBoxes();
  if (!$("results").hidden) drawPodium();
  requestAnimationFrame(loop);
}
CATS.forEach(c => $("team").add(new Option(c[4])));
$("team").onchange = () => applyTeam($("team").value);
// keep only ONE Grand Prix (NYC, value "0", is never removed)
[...$("track").options]
  .filter(o => o.value !== "0" && /grand\s*prix/i.test(o.text))
  .forEach(o => o.remove());
$("track").add(new Option("Grand Prix Circuit", "2"));

// ========== LEADERBOARD: best past race times ==========
let records = [];
try { records = JSON.parse(localStorage.getItem("cometTimes")) || []; } catch (e) {}

// the Leaderboard lives OUTSIDE the brown box, on its right
const board = document.createElement("div");
board.id = "boardSide";
board.style.cssText = "flex:0 0 240px;box-sizing:border-box;padding:14px;" +
  "background:#fff8e9;color:#17243a;border:3px dashed #765548;border-radius:16px;" +
  "font-family:'Roboto Mono',monospace;font-size:13px;text-align:center";
const layout = document.querySelector(".layout");
layout.append(board);

const page = document.querySelector("main");
page.style.cssText += "max-width:1300px;width:100%;box-sizing:border-box;margin-left:auto;margin-right:auto";
document.querySelector(".frame").style.minWidth = "0";
function fitBoard() {
  layout.style.flexWrap = innerWidth >= 900 ? "nowrap" : "wrap";
}
addEventListener("resize", fitBoard);
fitBoard();

function showBoard() {
  const track = $("track").value;
  const title = document.createElement("h2");
  title.textContent = "Leaderboard 🏆";
  const info = document.createElement("p");
  info.textContent = ($("track").selectedOptions[0]?.text || "") + ". Saved on this device only.";
  const list = document.createElement("ol");
  list.style.cssText = "padding-left:28px;text-align:left";
  records.filter(r => r.track === track).forEach(r => {
    const li = document.createElement("li");
    li.textContent = r.name + " " + clock(r.time);
    list.append(li);
  });
  board.replaceChildren(title, info, list.children.length ? list : "No times yet");
}

// called when a race ends: keeps the 10 fastest times for each track
function saveTime(frames) {
  const track = $("track").value;
  records.push({ track, name: driverName(), time: frames });
  records.sort((a, b) => a.time - b.time);
  const count = {};
  records = records.filter(r => (count[r.track] = (count[r.track] || 0) + 1) <= 10);
  try { localStorage.setItem("cometTimes", JSON.stringify(records)); } catch (e) {}
  showBoard();
}
$("track").addEventListener("change", showBoard);
showBoard();
pick(0);
requestAnimationFrame(loop);