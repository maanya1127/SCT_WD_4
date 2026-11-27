const STORAGE_KEY = "skillcraft_todo_app_v1";

const defaultState = {
    activeListId: "general",
    filter: "all",
    lists: [
        { id: "general", name: "General" },
        { id: "study", name: "Study" }
    ],
    tasks: []
};

let state = loadState();
let editingTaskId = null;

const listTabsEl = document.getElementById("listTabs");
const newListInput = document.getElementById("newListInput");
const addListBtn = document.getElementById("addListBtn");
const taskForm = document.getElementById("taskForm");
const taskTitleInput = document.getElementById("taskTitleInput");
const taskDateInput = document.getElementById("taskDateInput");
const taskTimeInput = document.getElementById("taskTimeInput");
const filterBtns = document.querySelectorAll(".filter-btn");
const taskListEl = document.getElementById("taskList");
const emptyStateEl = document.getElementById("emptyState");

function loadState() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved && Array.isArray(saved.lists) && Array.isArray(saved.tasks)) {
            return saved;
        }
    } catch (err) {
        console.error("Failed to load saved tasks:", err);
    }
    return structuredClone(defaultState);
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatSchedule(dateStr, timeStr) {
    if (!dateStr && !timeStr) return "";
    const parts = [];
    if (dateStr) parts.push(`Date: ${dateStr}`);
    if (timeStr) parts.push(`Time: ${timeStr}`);
    return parts.join(" • ");
}

function renderLists() {
    listTabsEl.innerHTML = "";
    state.lists.forEach((list) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `list-tab ${list.id === state.activeListId ? "active" : ""}`;
        btn.textContent = list.name;
        btn.addEventListener("click", () => {
            state.activeListId = list.id;
            editingTaskId = null;
            saveState();
            render();
        });
        listTabsEl.appendChild(btn);
    });
}

function renderFilters() {
    filterBtns.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.filter === state.filter);
    });
}

function renderTasks() {
    const visibleTasks = state.tasks.filter((task) => {
        if (task.listId !== state.activeListId) return false;
        if (state.filter === "active") return !task.completed;
        if (state.filter === "completed") return task.completed;
        return true;
    });

    taskListEl.innerHTML = "";
    emptyStateEl.style.display = visibleTasks.length === 0 ? "block" : "none";

    visibleTasks.forEach((task) => {
        const li = document.createElement("li");
        li.className = `task-item ${task.completed ? "completed" : ""}`;

        if (editingTaskId === task.id) {
            const editRow = document.createElement("div");
            editRow.className = "edit-row";

            const titleInput = document.createElement("input");
            titleInput.type = "text";
            titleInput.className = "edit-input";
            titleInput.value = task.title;

            const dateInput = document.createElement("input");
            dateInput.type = "date";
            dateInput.className = "edit-date";
            dateInput.value = task.date || "";

            const timeInput = document.createElement("input");
            timeInput.type = "time";
            timeInput.className = "edit-time";
            timeInput.value = task.time || "";

            const saveBtn = document.createElement("button");
            saveBtn.type = "button";
            saveBtn.className = "btn save";
            saveBtn.textContent = "Save";
            saveBtn.addEventListener("click", () => {
                const updatedTitle = titleInput.value.trim();
                if (!updatedTitle) return;
                task.title = updatedTitle;
                task.date = dateInput.value;
                task.time = timeInput.value;
                editingTaskId = null;
                saveState();
                render();
            });

            const cancelBtn = document.createElement("button");
            cancelBtn.type = "button";
            cancelBtn.className = "btn cancel";
            cancelBtn.textContent = "Cancel";
            cancelBtn.addEventListener("click", () => {
                editingTaskId = null;
                renderTasks();
            });

            editRow.append(titleInput, dateInput, timeInput, saveBtn, cancelBtn);
            li.appendChild(editRow);
        } else {
            const main = document.createElement("div");
            main.className = "task-main";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.checked = task.completed;
            checkbox.addEventListener("change", () => {
                task.completed = checkbox.checked;
                saveState();
                renderTasks();
            });

            const textGroup = document.createElement("div");
            const titleEl = document.createElement("div");
            titleEl.className = "task-title";
            titleEl.textContent = task.title;
            textGroup.appendChild(titleEl);

            const scheduleText = formatSchedule(task.date, task.time);
            if (scheduleText) {
                const metaEl = document.createElement("div");
                metaEl.className = "task-meta";
                metaEl.textContent = scheduleText;
                textGroup.appendChild(metaEl);
            }

            main.append(checkbox, textGroup);

            const actions = document.createElement("div");
            actions.className = "task-actions";

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "btn edit";
            editBtn.textContent = "Edit";
            editBtn.addEventListener("click", () => {
                editingTaskId = task.id;
                renderTasks();
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "btn delete";
            deleteBtn.textContent = "Delete";
            deleteBtn.addEventListener("click", () => {
                state.tasks = state.tasks.filter((t) => t.id !== task.id);
                saveState();
                renderTasks();
            });

            actions.append(editBtn, deleteBtn);
            li.append(main, actions);
        }

        taskListEl.appendChild(li);
    });
}

function render() {
    renderLists();
    renderFilters();
    renderTasks();
}

addListBtn.addEventListener("click", () => {
    const name = newListInput.value.trim();
    if (!name) return;

    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString().slice(-4)}`;
    state.lists.push({ id, name });
    state.activeListId = id;
    newListInput.value = "";
    saveState();
    render();
});

newListInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
        e.preventDefault();
        addListBtn.click();
    }
});

taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = taskTitleInput.value.trim();
    if (!title) return;

    state.tasks.unshift({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        listId: state.activeListId,
        title,
        date: taskDateInput.value,
        time: taskTimeInput.value,
        completed: false
    });

    taskTitleInput.value = "";
    taskDateInput.value = "";
    taskTimeInput.value = "";
    saveState();
    renderTasks();
});

filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
        state.filter = btn.dataset.filter;
        saveState();
        render();
    });
});

render();