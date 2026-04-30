

import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [reminder, setReminder] = useState("");
  const [editNoteId, setEditNoteId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState("latest");
  const [darkMode, setDarkMode] = useState(localStorage.getItem("darkMode") === "true");
  const [toast, setToast] = useState({ open: false, message: "", type: "success" });
  const toastTimerRef = useRef(null);
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [username, setUsername] = useState(localStorage.getItem("username") || "");

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registerUsername, setRegisterUsername] = useState("");

  // Fetch notes only if logged in
  useEffect(() => {
    if (token) fetchNotes();
  }, [token]);

  const fetchNotes = async () => {
    try {
      const res = await axios.get(`${API_URL}/notes`, {
        headers: { Authorization: token },
      });
      setNotes(res.data);
    } catch (err) {
      console.error("Error fetching notes:", err);
    }
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setReminder("");
    setEditNoteId(null);
  };

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimerRef.current);
    setToast({ open: true, message, type });
    toastTimerRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, open: false }));
    }, 2600);
  };

  useEffect(() => {
    document.body.classList.toggle("dark-mode", darkMode);
    localStorage.setItem("darkMode", darkMode);
  }, [darkMode]);

  useEffect(() => {
    return () => clearTimeout(toastTimerRef.current);
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const saveNote = async () => {
    if (!title || !content) return showToast("Please fill all fields", "error");
    try {
      const noteData = { title, content, reminder };
      if (editNoteId) {
        await axios.put(`${API_URL}/notes/${editNoteId}`, noteData, {
          headers: { Authorization: token },
        });
        showToast("Note updated successfully", "success");
      } else {
        await axios.post(`${API_URL}/notes`, noteData, {
          headers: { Authorization: token },
        });
        showToast("Note added successfully", "success");
      }
      resetForm();
      fetchNotes();
    } catch (err) {
      console.error("Error saving note:", err);
      showToast("Could not save note", "error");
    }
  };

  const deleteNote = async (id) => {
    try {
      await axios.delete(`${API_URL}/notes/${id}`, {
        headers: { Authorization: token },
      });
      showToast("Note deleted", "success");
      fetchNotes();
    } catch (err) {
      console.error("Error deleting note:", err);
      showToast("Could not delete note", "error");
    }
  };

  const editNote = (note) => {
    setTitle(note.title);
    setContent(note.content);
    setReminder(note.reminder ? new Date(note.reminder).toISOString().slice(0, 16) : "");
    setEditNoteId(note._id);
  };

  const cancelEdit = () => {
    resetForm();
  };

  const getCreatedAt = (note) => {
    if (note.createdAt) return new Date(note.createdAt);
    return new Date(parseInt(note._id.substring(0, 8), 16) * 1000);
  };

  const isReminderNear = (note) => {
    if (!note.reminder) return false;
    const diff = new Date(note.reminder) - new Date();
    return diff > 0 && diff < 3600000;
  };

  const visibleNotes = notes
    .filter((note) => {
      const search = searchQuery.toLowerCase();
      return (
        note.title.toLowerCase().includes(search) ||
        note.content.toLowerCase().includes(search)
      );
    })
    .sort((a, b) => {
      const aDate = getCreatedAt(a);
      const bDate = getCreatedAt(b);
      return sortOrder === "latest" ? bDate - aDate : aDate - bDate;
    });

  const emptyStateTitle = searchQuery ? "No notes matched your search" : "No notes yet";
  const emptyStateMessage = searchQuery
    ? "Try a different keyword or add a new note."
    : "Start by adding one and it will appear here.";

  // Reminder Alerts
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      notes.forEach((note) => {
        if (note.reminder) {
          const reminderTime = new Date(note.reminder);
          const diff = reminderTime - now;
          if (diff > 0 && diff < 60000) {
            showToast(`⏰ Reminder: "${note.title}"`, "success");
          }
        }
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [notes]);

  // Login / Register
  const handleAuth = async () => {
    try {
      if (isLogin) {
        const res = await axios.post(`${API_URL}/login`, { email, password });
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("username", res.data.username);
        setToken(res.data.token);
        setUsername(res.data.username);
      } else {
        await axios.post(`${API_URL}/register`, {
          username: registerUsername,
          email,
          password,
        });
        alert("Registration Successful! Please login.");
        setIsLogin(true);
      }
    } catch (err) {
      alert("Authentication failed. Check details.");
    }
  };

  const logout = () => {
    localStorage.clear();
    setToken("");
    setUsername("");
  };

  // --- UI ---
  if (!token) {
    return (
      <div className="App">
        <div className="auth-wrapper">
          <div className="auth-header">
            <h1>{isLogin ? "Welcome Back" : "Join Us"} 🧠</h1>
            <p>{isLogin ? "Sign in to your account" : "Create your account to get started"}</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); handleAuth(); }}>
            {!isLogin && (
              <label>
                <span>Username</span>
                <input
                  type="text"
                  placeholder="Choose a username"
                  value={registerUsername}
                  onChange={(e) => setRegisterUsername(e.target.value)}
                  required
                />
              </label>
            )}
            <label>
              <span>Email</span>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <button type="submit" className="primary-btn">
              {isLogin ? "Sign In" : "Create Account"}
            </button>
          </form>
          <div className="auth-toggle">
            <p>
              {isLogin ? "Don't have an account?" : "Already have an account?"}
              <button
                type="button"
                className="toggle-btn"
                onClick={() => setIsLogin(!isLogin)}
              >
                {isLogin ? "Register" : "Login"}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Notes Dashboard
  return (
    <div className="App">
      <h1>📝 Welcome {username}!</h1>
      <div className="top-bar">
        <button className="theme-toggle" onClick={toggleDarkMode}>
          {darkMode ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>
        <button className="logout" onClick={logout}>
          Logout
        </button>
      </div>
      <div className="note-form">
        <div className="form-header">
          <div>
            <h2>{editNoteId ? "Edit Note" : "Create a Note"}</h2>
            <p>{editNoteId ? "Update your note details below." : "Write something useful and save it."}</p>
          </div>
          {editNoteId && (
            <button className="cancel-btn" onClick={cancelEdit}>
              Cancel edit
            </button>
          )}
        </div>
        <label>
          <span>Title</span>
          <input
            type="text"
            placeholder="Note title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          <span>Content</span>
          <textarea
            rows="5"
            placeholder="Write your note here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </label>
        <label>
          <span>Reminder</span>
          <input
            type="datetime-local"
            value={reminder}
            onChange={(e) => setReminder(e.target.value)}
          />
        </label>
        <button className="primary-btn" onClick={saveNote}>
          {editNoteId ? "Update Note" : "Add Note"}
        </button>
      </div>

      <div className="notes-toolbar">
        <input
          className="search-input"
          type="search"
          placeholder="Search notes..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <div className="sort-actions">
          <button
            className={sortOrder === "latest" ? "sort-btn active" : "sort-btn"}
            onClick={() => setSortOrder("latest")}
          >
            Latest first
          </button>
          <button
            className={sortOrder === "oldest" ? "sort-btn active" : "sort-btn"}
            onClick={() => setSortOrder("oldest")}
          >
            Oldest first
          </button>
        </div>
      </div>

      {notes.length === 0 ? (
        <div className="welcome-card">
          <div className="welcome-icon">📝</div>
          <h2>Welcome to your Notes App!</h2>
          <p>This is where your thoughts and reminders live. Start by adding your first note below.</p>
        </div>
      ) : visibleNotes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h2>{emptyStateTitle}</h2>
          <p>{emptyStateMessage}</p>
        </div>
      ) : (
        <div className="notes-container">
          {visibleNotes.map((note) => (
            <div key={note._id} className={`note-card ${isReminderNear(note) ? "reminder-soon" : ""}`}>
              <div className="note-card-header">
                <h3>{note.title}</h3>
                <small>{note.reminder ? `${new Date(note.reminder).toLocaleString()}` : ""}</small>
              </div>
              <p>{note.content}</p>
              <div className="note-card-actions">
                <button className="edit-btn" onClick={() => editNote(note)}>
                  ✏️ Edit
                </button>
                <button className="delete-btn" onClick={() => deleteNote(note._id)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <div className={`toast ${toast.open ? "show" : ""} ${toast.type}`}>
        {toast.message}
      </div>
    </div>
  );
}

export default App;