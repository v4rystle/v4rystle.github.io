const themeToggle = document.getElementById("themeToggle");

if (themeToggle) {
  function showTheme(isLight) {
    document.body.classList.toggle("light-mode", isLight);
    themeToggle.textContent = isLight ? "Switch to Dark Mode" : "Switch to Light Mode";
  }

  showTheme(localStorage.getItem("theme") === "light"); // load saved theme

  themeToggle.onclick = function () {
    const isLight = !document.body.classList.contains("light-mode");
    showTheme(isLight);
    localStorage.setItem("theme", isLight ? "light" : "dark"); // save it
  };
}