

const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const bcrypt = require("bcryptjs");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;
const MONGO_URI = "mongodb://127.0.0.1:27017/mern_notes";
const JWT_SECRET = "secret123";

// --- MongoDB Models ---
const userSchema = new mongoose.Schema({
  username: String,
  email: { type: String, unique: true },
  password: String,
});

const User = mongoose.model("User", userSchema);

const noteSchema = new mongoose.Schema({
  user: String, // store user id
  title: String,
  content: String,
  reminder: Date,
}, { timestamps: true });

const Note = mongoose.model("Note", noteSchema);

// --- JWT Middleware ---
const authMiddleware = (req, res, next) => {
  const token = req.headers["authorization"];
  if (!token) return res.status(401).json({ error: "Access Denied" });

  try {
    const verified = jwt.verify(token, JWT_SECRET);
    req.user = verified;
    next();
  } catch (err) {
    res.status(400).json({ error: "Invalid Token" });
  }
};

// --- Register ---
app.post("/register", async (req, res) => {
  const { username, email, password } = req.body;
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = new User({ username, email, password: hashedPassword });
    await newUser.save();
    res.json({ message: "User Registered Successfully" });
  } catch (err) {
    res.status(400).json({ error: "Email already exists or invalid" });
  }
});

// --- Login ---
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "User not found" });

    const validPass = await bcrypt.compare(password, user.password);
    if (!validPass) return res.status(400).json({ error: "Invalid password" });

    const token = jwt.sign({ _id: user._id }, JWT_SECRET);
    res.json({ token, username: user.username });
  } catch (err) {
    res.status(400).json({ error: "Login failed" });
  }
});

// --- Get All Notes (User-specific) ---
app.get("/notes", authMiddleware, async (req, res) => {
  const notes = await Note.find({ user: req.user._id });
  res.json(notes);
});

// --- Add Note ---
app.post("/notes", authMiddleware, async (req, res) => {
  const { title, content, reminder } = req.body;
  const note = new Note({
    user: req.user._id,
    title,
    content,
    reminder,
  });
  await note.save();
  res.json(note);
});

// --- Delete Note ---
app.delete("/notes/:id", authMiddleware, async (req, res) => {
  await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  res.json({ message: "Note deleted" });
});

// --- Update Note ---
app.put("/notes/:id", authMiddleware, async (req, res) => {
  const { title, content, reminder } = req.body;
  const updatedNote = await Note.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { title, content, reminder },
    { new: true }
  );
  res.json(updatedNote);
});

// --- Connect MongoDB ---
mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => console.log(err));

app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));