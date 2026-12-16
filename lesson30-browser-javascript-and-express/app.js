import express from "express";
import { engine } from "express-handlebars";

const PORT = 3000;

const app = express();

const tasks = {
  1: "Swim",
  2: "Ski",
};
let nextTaskId = 11


app.use(express.static("public"));
app.engine("hbs", engine({ extname: ".hbs", defaultLayout: false }));
app.set("view engine", "hbs");
app.set("views", "./views");

app.use(express.urlencoded({ extended: false }));

app.get("/", (req, res) => {
  res.render("home", {
    tasks: Object.entries(tasks).map(([id, description]) => ({ id, description }))
  });
});

app.post("/tasks", (req, res) => {
  const desc = req.body.task
  tasks[nextTaskId] = desc
  nextTaskId++;
  res.redirect(303, "/")
})

/**
 * IS NOT possible to request from an HTML Form!!!
 * Forms only allow POST or GET.
 * BUT we may request through fetch()
 */
app.put("/tasks/:id", (req, res) => {})

app.delete("/tasks/:id", (req, res) => {
  delete tasks[req.params.id];
  res.redirect(303, "/");
})

/**
 * Possible workaround for above problem.
 * Eventually done on 3rd Assignment
 */
app.post("/tasks/:id/update", (req, res) => {})

app.post("/tasks/:id/delete", (req, res) => {})


app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
