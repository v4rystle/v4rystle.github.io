const list = document.getElementById("comments");
let saved = JSON.parse(localStorage.getItem("comments")) || [];

function save() {
  localStorage.setItem("comments", JSON.stringify(saved));
}

function show() {
  list.innerHTML = "";
  saved.forEach(function (c, i) {
    const p = document.createElement("p");
    p.textContent = c.name + ": " + c.text + " ";

    const x = document.createElement("button");
    x.textContent = "✕";
    x.title = "Delete";
    x.style.cssText = "cursor:pointer; margin-left:10px; border:0; background:none; color:#B23A48; font-size:18px;";
    x.onclick = function () {
      saved.splice(i, 1);   // remove this one
      save();
      show();
    };

    p.appendChild(x);
    list.appendChild(p);
  });
}

document.getElementById("post").onclick = function () {
  const name = document.getElementById("cname").value.trim();
  const text = document.getElementById("ctext").value.trim();
  if (!name || !text) return;   // both boxes must be filled

  saved.unshift({ name: name, text: text });   // newest on top
  save();
  document.getElementById("ctext").value = "";
  show();
  list.firstChild.classList.add("new");
};

show();