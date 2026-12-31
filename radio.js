// 1. Famous radio lines (no driver names)
const LINES = [
  [/Radio check/,     "Friday, then Saturday, Sunday, what?"],
  [/tyres are gone/,  "Bono, my tyres are gone!"],
  [/need more speed/, "GP2 engine. GP2!"],
  [/misjudged/,       "I am stupid."],
  [/got damage/,      "Leave me alone, I know what I'm doing."],
  [/We won/,          "Simply lovely!"]
];                   // "My seat is full of water!" is already in the game

const originalSay = say;
say = function (message, who) {
  const match = !who && LINES.find(l => l[0].test(message));
  originalSay(match ? match[1] : message, who);
};

// 2. Pick any cat with any team
const teamLabel = document.createElement("p");
teamLabel.innerHTML = '<label>Team <select id="team"></select></label>';
document.getElementById("who").after(teamLabel);
const teamSelect = document.getElementById("team");
CATS.map(c => c[4]).forEach(name => teamSelect.add(new Option(name)));

function applyTeam(team) {
  const mine = CATS[me], other = CATS.find(c => c[4] === team);
  [1, 3, 4].forEach(i => [mine[i], other[i]] = [other[i], mine[i]]);   // swap colours and team
  el("kart").value = mine[1];
  el("trim").value = mine[3];
  el("helmet").value = mine[1];
  el("who").textContent = mine[0] + " cat, " + mine[4];
  preview();
}
teamSelect.onchange = () => applyTeam(teamSelect.value);

const originalPick = pick;
pick = function (step) {          // keep your team when you change cat
  originalPick(step);
  applyTeam(teamSelect.value);
};