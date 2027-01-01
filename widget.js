(() => {
  const toggle = document.createElement("button");
  toggle.className = "widget-toggle";
  toggle.textContent = "🐱";
  toggle.setAttribute("aria-label", "Open time and greeting");

  const panel = document.createElement("div");
  panel.className = "side-box";
  panel.hidden = true;
  panel.innerHTML =
    '<div id="clock"></div>' +
    '<div id="date"></div>' +
    '<button id="hi">Hi</button>' +
    '<p id="welcome" aria-live="polite"></p>';

  document.body.append(panel, toggle);

  toggle.onclick = () => {
    panel.hidden = !panel.hidden;
    toggle.blur();
  };

  function tick() {
    const now = new Date();
    document.getElementById("clock").textContent =
      now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    document.getElementById("date").textContent =
      now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  }
  tick();
  setInterval(tick, 1000);

  document.getElementById("hi").onclick = () => {
    document.getElementById("welcome").textContent = "Meow! Welcome to my portfolio!";
    panel.animate({ rotate: ["0deg", "-6deg", "6deg", "-3deg", "0deg"] }, 500);
  };
})();