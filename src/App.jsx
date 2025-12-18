import React, { useEffect, useState, useRef } from "react";

const API_URL = "https://692950859d311cddf348ff9b.mockapi.io/todos";
const LOCAL_STORAGE_KEY = "beltifeTasks";
const SYNC_STATUS_KEY = "beltifeSyncStatus";

function formatForInput(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function formatForDisplay(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr).toLocaleString();
}

export default function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("Medium");
  const [tagsInput, setTagsInput] = useState("");
  const [search, setSearch] = useState("");
  const [filterPriority, setFilterPriority] = useState("all");
  const [statusMsg, setStatusMsg] = useState({ text: "", type: "info" });
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);
  const [pendingDeleteId, setPendingDeleteId] = useState(null);
  const tagSuggestionsRef = useRef(null);

  useEffect(() => {
    fetchTodos();
  }, []);

  function saveToLocal(todosToSave) {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(todosToSave));
    } catch (e) {
      console.warn(e);
    }
  }

  async function fetchTodos() {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error("Fetch failed");
      const data = await res.json();
      setTodos(data || []);
      saveToLocal(data || []);
      localStorage.setItem(SYNC_STATUS_KEY, "synced");
    } catch (e) {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        setTodos(JSON.parse(cached));
        setStatusMsg({
          text: "Offline mode: showing saved tasks.",
          type: "info",
        });
        localStorage.setItem(SYNC_STATUS_KEY, "offline");
      } else {
        setTodos([]);
        setStatusMsg({ text: "Unable to load tasks.", type: "error" });
      }
    }
  }

  function getAllUniqueTags() {
    const set = new Set();
    todos.forEach((t) => {
      if (Array.isArray(t.tags)) t.tags.forEach((tg) => set.add(tg));
    });
    return Array.from(set).sort();
  }

  function showTagSuggestions(currentInput) {
    const el = tagSuggestionsRef.current;
    if (!el) return [];
    if (!currentInput.trim()) return [];
    const all = getAllUniqueTags();
    const lastComma = currentInput.lastIndexOf(",");
    const typedPart =
      lastComma === -1
        ? currentInput.trim().toLowerCase()
        : currentInput
            .substring(lastComma + 1)
            .trim()
            .toLowerCase();
    if (!typedPart) return [];
    return all.filter((t) => t.toLowerCase().indexOf(typedPart) === 0);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || !dueDate) {
      setStatusMsg({ text: "Title and Due Date are required!", type: "error" });
      return;
    }
    const tagsArray = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const payload = {
      title: title.trim(),
      description: description.trim(),
      dueDate,
      priority,
      tags: tagsArray,
    };

    try {
      setStatusMsg({
        text: editMode ? "Updating..." : "Saving...",
        type: "info",
      });
      let res;
      if (!editMode) {
        payload.completed = false;
        res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch(`${API_URL}/${editId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      if (!res.ok) throw new Error("Save failed");
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("Medium");
      setTagsInput("");
      setEditMode(false);
      setEditId(null);
      setStatusMsg({ text: "Task saved.", type: "success" });
      fetchTodos();
    } catch (err) {
      console.error(err);
      setStatusMsg({
        text: "Failed to save task. Please try again.",
        type: "error",
      });
    }
  }

  async function toggleComplete(id, currently) {
    try {
      const res = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !currently }),
      });
      if (!res.ok) throw new Error("Toggle failed");
      fetchTodos();
    } catch (e) {
      setStatusMsg({ text: "Failed to update task.", type: "error" });
    }
  }

  function startEdit(todo) {
    setEditMode(true);
    setEditId(todo.id);
    setTitle(todo.title || "");
    setDescription(todo.description || "");
    setDueDate(formatForInput(todo.dueDate));
    setPriority(todo.priority || "Medium");
    setTagsInput(Array.isArray(todo.tags) ? todo.tags.join(", ") + ", " : "");
  }

  function askDelete(id) {
    setPendingDeleteId(id);
  }

  async function confirmDelete() {
    if (!pendingDeleteId) return;
    try {
      const res = await fetch(`${API_URL}/${pendingDeleteId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setPendingDeleteId(null);
      setStatusMsg({ text: "Task deleted.", type: "success" });
      fetchTodos();
    } catch (e) {
      setStatusMsg({ text: "Failed to delete task.", type: "error" });
    }
  }

  function cancelDelete() {
    setPendingDeleteId(null);
  }

  const filtered = todos
    .filter((t) =>
      filterPriority === "all"
        ? true
        : (t.priority || "Medium") === filterPriority
    )
    .filter((t) => {
      if (!search) return true;
      const q = search.toLowerCase();
      const tagsStr = Array.isArray(t.tags)
        ? t.tags.join(" ").toLowerCase()
        : "";
      return (
        (t.title || "").toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q) ||
        tagsStr.includes(q)
      );
    });

  const tagMatches = showTagSuggestions(tagsInput);

  return (
    <div className="container">
      <header className="app-header">
        <div className="brand">
          <h1>Beltife Apparel Tasks</h1>
          <p className="tagline">Craft · Sketch · Sew</p>
        </div>
        <div className="controls">
          <input
            className="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, tags, descriptions..."
            aria-label="Search tasks"
          />
          <select
            className="filter"
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}>
            <option value="all">All priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>
      </header>

      <main className="main-grid">
        <aside className="form-panel">
          <form id="todo-form" onSubmit={handleSubmit}>
            <h2>{editMode ? "Edit Task" : "Add New Task"}</h2>
            <label htmlFor="title">Title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <label htmlFor="description">Description (Optional)</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />

            <label htmlFor="dueDate">Due Date & Time</label>
            <input
              id="dueDate"
              type="datetime-local"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
            />

            <label htmlFor="priority">Priority</label>
            <select
              id="priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Low">Low</option>
            </select>

            <label htmlFor="tag">Tags (e.g., fittings, samples, urgent)</label>
            <div className="tag-input-wrapper">
              <input
                id="tag"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                autoComplete="off"
              />
              <div
                ref={tagSuggestionsRef}
                className={`tag-suggestions ${
                  tagMatches.length ? "visible" : ""
                }`}>
                {tagMatches.map((m) => (
                  <div
                    key={m}
                    className="tag-suggestion-item"
                    onClick={() =>
                      setTagsInput((cur) => {
                        const lastComma = cur.lastIndexOf(",");
                        const before =
                          lastComma === -1
                            ? ""
                            : cur.substring(0, lastComma + 1) + " ";
                        return before + m + ", ";
                      })
                    }>
                    {m}
                  </div>
                ))}
              </div>
            </div>

            <button id="addBtn" type="submit">
              {editMode ? "Update Task" : "Add Task"}
            </button>
          </form>

          <div
            id="status"
            className={`status ${statusMsg.type || "info"}`}
            role="status"
            aria-live="polite"
            aria-atomic="true">
            {statusMsg.text}
          </div>
        </aside>

        <section className="list-panel">
          <h2>Your Tasks</h2>
          <div id="todo-list" className="todo-list">
            {filtered.length === 0 && (
              <p className="empty-state">
                No tasks yet. Add your first task above.
              </p>
            )}
            {filtered.map((todo) => {
              const isOverdue = todo.dueDate
                ? new Date(todo.dueDate) < new Date()
                : false;
              return (
                <div
                  key={todo.id}
                  className={`todo-item ${todo.completed ? "completed" : ""} ${
                    isOverdue ? "overdue" : ""
                  }`}>
                  <div className="todo-left">
                    <div className="badges">
                      {todo.priority && (
                        <span className={`badge priority-${todo.priority}`}>
                          {todo.priority}
                        </span>
                      )}
                      {Array.isArray(todo.tags) &&
                        todo.tags.map((t) => (
                          <span key={t} className="badge tag">
                            {t}
                          </span>
                        ))}
                    </div>
                    <h3 className="todo-title">{todo.title}</h3>
                    <p className="todo-desc">{todo.description}</p>
                    <p className="todo-date">
                      Due: {formatForDisplay(todo.dueDate)}
                    </p>
                  </div>
                  <div className="todo-actions">
                    <button
                      className="btn-complete"
                      onClick={() => toggleComplete(todo.id, !!todo.completed)}>
                      ✔
                    </button>
                    <button
                      className="btn-edit"
                      onClick={() => startEdit(todo)}>
                      Edit
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => askDelete(todo.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* delete modal */}
      {pendingDeleteId && (
        <div
          className="modal"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="deleteModalTitle">
          <div className="modal-content">
            <h3 id="deleteModalTitle">Delete Task</h3>
            <p id="deleteModalMessage">
              Are you sure you want to delete this task?
            </p>
            <div className="modal-actions">
              <button className="btn-confirm" onClick={confirmDelete}>
                Delete
              </button>
              <button className="btn-cancel" onClick={cancelDelete}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
