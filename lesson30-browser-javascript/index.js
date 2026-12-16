window.addEventListener("load", main);

function main() {
  console.log("Initializing JS code...");
  // alert("Hello ISEL")
  document.getElementById("btAdd").addEventListener("click", addTask);
  document.getElementById("btJoke").addEventListener("click", addJoke);
}

function addTask() {
  const elemTasks = document.getElementById("listOfTasks");
  const elemInput = document.getElementById("txtTask");
  elemTasks.insertAdjacentHTML("beforeend", `<li>${elemInput.value}</li>`);
}

async function addJoke() {
  const resp = await fetch("https://v2.jokeapi.dev/joke/Programming");
  const body = await resp.json();
  const elemTasks = document.getElementById("listOfTasks");
  elemTasks.insertAdjacentHTML("afterbegin", `<li>${body.joke}</li>`);
}
