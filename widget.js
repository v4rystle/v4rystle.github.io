// make the box
const box = document.createElement("div");
box.className = "side-box";
box.innerHTML =
  '<div id="clock"></div>' +
  '<div id="date"></div>' +
  '<button id="hi">Hi 👋</button>' +
  '<p id="welcome" aria-live="polite"></p>';
document.body.appendChild(box);

// time and date
function tick() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString();
  document.getElementById("date").textContent = now.toDateString();
}
tick();
setInterval(tick, 1000);   // update every second

// Hi button
document.getElementById("hi").onclick = function () {
  document.getElementById("welcome").textContent = "Welcome to my portfolio!";

  // shake up and down
  document.querySelector("main").animate(
    { translate: ["0 0", "0 -15px", "0 15px", "0 -10px", "0 10px", "0 0"] },
    600
  );
};