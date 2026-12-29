function goToPage(page) {
  window.location.href = page;
}
function showPages (){
  const pages = document.getElementById("pages");
  pages.hidden = !pages.hidden;
}

let timer;
function showTime() {
  function update() {
    document.getElementById("demo").innerHTML = new Date().toLocaleString();
  }

  update();
  clearInterval(timer);
  timer = setInterval(update, 1000);
}

function showNotification() {
  const card = document.getElementById("card");
  card.classList.add("shake");

  setTimeout(function () {
    card.classList.remove("shake");
    alert("welcome to my resume!");
  }, 500);
}

function toggleTheme(){
  const isDark = document.body.classList.toggle("dark-mode");
  localStorage.setItem("theme", isDark ? "dark" : "light");
}

function loadTheme() {
  const isDark = localStorage.getItem("theme") === "dark";
  document.body.classList.toggle("dark-mode", isDark);
}

loadTheme();
window.addEventListener("pageshow", loadTheme);
