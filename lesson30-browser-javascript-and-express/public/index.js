window.addEventListener("load", main);

function main() {
  console.log("Initializing JS code...");
  // alert("Hello ISEL")
  document.getElementById("btJoke").addEventListener("click", addJoke);
}

async function addJoke() {
  const resp = await fetch("https://v2.jokeapi.dev/joke/Programming");
  const body = await resp.json();
  const elemTasks = document.getElementById("listOfTasks");
  elemTasks.insertAdjacentHTML("afterbegin", `<li>${body.joke}</li>`);
}
