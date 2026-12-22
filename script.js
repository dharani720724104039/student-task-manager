// Shortcut to find an element by its id
const $ = (id) => document.getElementById(id);

// 1. Load saved tasks and ignore damaged entries
function isTask(t) {
  return Boolean(t) &&
    typeof t.id === "number" &&
    typeof t.done === "boolean" &&
    typeof t.title === "string" &&
    typeof t.description === "string" &&
    typeof t.due === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(t.due) &&
    ["High", "Medium", "Low"].includes(t.priority);
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem("tasks"));
    return Array.isArray(saved) ? saved.filter(isTask) : [];
  } catch (error) {
    return [];
  }
}

let tasks = load();
let editingId = null;

function save() {
  try {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  } catch (error) {
    alert("Your changes could not be saved in this browser.");
  }
}

// Today's date as YYYY-MM-DD in the local time zone
function today() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// 2. Add or update a task
$("taskForm").addEventListener("submit", (event) => {
  event.preventDefault();

  const title = $("title").value.trim();
  const due = $("due").value;
  const oldTask = tasks.find((task) => task.id === editingId);

  if (!title) {
    $("error").textContent = "Enter a task title.";
    return;
  }

  if (!due) {
    $("error").textContent = "Choose a due date.";
    return;
  }

  if (due < today() && (!oldTask || oldTask.due !== due)) {
    $("error").textContent = "The due date cannot be in the past.";
    return;
  }

  const data = {
    title,
    due,
    description: $("description").value.trim(),
    priority: $("priority").value
  };

  if (oldTask) {
    Object.assign(oldTask, data);
  } else {
    tasks.push({ id: Date.now(), done: false, ...data });
  }

  save();
  resetForm();
  render();
});

function resetForm() {
  editingId = null;
  $("taskForm").reset();
  $("error").textContent = "";
  $("formTitle").textContent = "Add task";
  $("saveBtn").textContent = "Add task";
  $("cancelBtn").hidden = true;
}

$("cancelBtn").addEventListener("click", resetForm);

function startEdit(task) {
  editingId = task.id;
  $("title").value = task.title;
  $("description").value = task.description;
  $("priority").value = task.priority;
  $("due").value = task.due;
  $("formTitle").textContent = "Edit task";
  $("saveBtn").textContent = "Save changes";
  $("cancelBtn").hidden = false;
  $("add").scrollIntoView({ behavior: "smooth" });
}

// 3. Create safe text elements (user text is never interpreted as HTML)
function makeElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function makeCard(task) {
  const item = makeElement("li", "");
  item.className = `task ${task.priority}${task.done ? " done" : ""}`;

  const toggle = makeElement("button", task.done ? "Mark pending" : "Complete");
  toggle.type = "button";
  toggle.onclick = () => {
    task.done = !task.done;
    save();
    render();
  };

  const edit = makeElement("button", "Edit");
  edit.type = "button";
  edit.onclick = () => startEdit(task);

  const remove = makeElement("button", "Delete");
  remove.type = "button";
  remove.onclick = () => {
    if (!confirm("Delete this task?")) return;
    tasks = tasks.filter((item) => item.id !== task.id);
    if (editingId === task.id) resetForm();
    save();
    render();
  };

  item.append(
    makeElement("h4", task.title),
    makeElement("p", task.description),
    makeElement("p", `${task.priority} priority, due ${task.due}`),
    toggle,
    edit,
    remove
  );

  return item;
}

// 4. Update dashboard, today's tasks and filtered task list
function render() {
  const completedCount = tasks.filter((task) => task.done).length;
  const percent = tasks.length
    ? Math.round((completedCount / tasks.length) * 100)
    : 0;

  $("total").textContent = tasks.length;
  $("completed").textContent = completedCount;
  $("pending").textContent = tasks.length - completedCount;
  $("percent").textContent = `${percent}%`;
  $("bar").value = percent;

  const dueToday = tasks.filter((task) => task.due === today());
  $("todayList").replaceChildren(
    ...(dueToday.length
      ? dueToday.map((task) =>
          makeElement("li", `${task.title}${task.done ? " (completed)" : ""}`)
        )
      : [makeElement("li", "Nothing due today.")])
  );

  const search = $("search").value.toLowerCase();
  const status = $("status").value;
  const priority = $("filterPriority").value;
  const sortOrder = $("sort").value;

  const visible = tasks
    .filter((task) => task.title.toLowerCase().includes(search))
    .filter((task) => status === "All" || task.done === (status === "Completed"))
    .filter((task) => priority === "All" || task.priority === priority)
    .sort((a, b) =>
      sortOrder === "asc"
        ? a.due.localeCompare(b.due)
        : b.due.localeCompare(a.due)
    );

  $("taskList").replaceChildren(...visible.map(makeCard));
  $("empty").hidden = visible.length > 0;
}

// Re-render when search or filters change
["search", "status", "filterPriority", "sort"].forEach((id) => {
  $(id).addEventListener("input", render);
});

// Keep multiple open tabs in sync
window.addEventListener("storage", () => {
  tasks = load();
  render();
});

// Update the minimum due date when returning to the page
function refresh() {
  $("due").min = today();
  render();
}

document.addEventListener("visibilitychange", refresh);
refresh();
