const board = document.getElementById("board");
const message = document.getElementById("status");
const movesText = document.getElementById("moves");
const timeText = document.getElementById("time");
const numbers = [1,2,3,4,5,6,7,8,1,2,3,4,5,6,7,8];
numbers.sort(() => Math.random() - 0.5);   // shuffle

let first = null;     // first card clicked
let waiting = false;  // true while wrong cards are showing
let pairs = 0;
let moves = 0;
let seconds = 0;
let timer = null;

for (let i = 0; i < 16; i++) {
  const card = document.createElement("div");
  card.className = "card";
  card.dataset.number = numbers[i];

  card.onclick = function () {
    if (waiting || card.innerHTML !== "") return;

    // start the timer on the first click
    if (timer === null) {
      timer = setInterval(function () {
        seconds++;
        timeText.textContent = "Time: " + seconds + "s";
      }, 500);
    }

    card.innerHTML = '<img src="hero' + numbers[i] + '.png" alt="Hero">';

    if (first === null) {
      first = card;
      return;
    }

    moves++;
    movesText.textContent = "Moves: " + moves;

    if (first.dataset.number === card.dataset.number) {
      pairs++;
      first = null;
      message.textContent = "Match!";

      if (pairs === 8) {
        clearInterval(timer);   // stop the timer
        message.textContent = "You won in " + seconds + " seconds!";
      }
    } else {
      waiting = true;
      message.textContent = "Try again!";
      setTimeout(function () {
        first.innerHTML = "";
        card.innerHTML = "";
        first = null;
        waiting = false;
      }, 800);
    }
  };

  board.appendChild(card);
}

document.getElementById("again").onclick = () => location.reload();