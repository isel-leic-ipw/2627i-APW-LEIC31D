window.addEventListener("load", main);

function main() {
  console.log("Initializing JS code...");
  // alert("Hello ISEL")
  document.getElementById("btJoke").addEventListener("click", addJoke);
  document.querySelectorAll("#listOfTasks button").forEach((button) => {
    const taskId = button.parentElement.id.slice("task".length);
    button.addEventListener("click", () => deleteTask(taskId));
  });
}

async function deleteTask(taskId) {
  const response = await fetch(`/tasks/${encodeURIComponent(taskId)}`, {
    method: "DELETE",
  });
  if (response.redirected) {
    window.location.assign(response.url);
  }
}

async function addJoke() {
  const resp = await fetch("https://v2.jokeapi.dev/joke/Programming");
  const body = await resp.json();
  const elemTasks = document.getElementById("listOfTasks");
  elemTasks.insertAdjacentHTML("afterbegin", `<li>${body.joke}</li>`);
}
