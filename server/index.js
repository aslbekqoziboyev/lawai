require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const User = require('./models/User');
const UserStats = require('./models/UserStats');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb+srv://coursemaker_1128:Azamat123@database.fjavu3b.mongodb.net/myDatabase')
  .then(() => console.log('MongoDB connected successfully'))
  .catch((err) => console.error('MongoDB connection error:', err));

// Routes

// Signup
app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "Bu email allaqachon ro'yxatdan o'tgan." });
    }

    const newUser = new User({ name, email, password });
    const savedUser = await newUser.save();

    // Create initial stats for the new user
    const newStats = new UserStats({ userId: savedUser._id });
    await newStats.save();

    res.status(201).json({ message: "Muvaffaqiyatli ro'yxatdan o'tdingiz!" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server xatosi yuz berdi." });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: "Email yoki parol noto'g'ri." });
    }

    if (user.password !== password) {
      return res.status(400).json({ message: "Email yoki parol noto'g'ri." });
    }

    res.status(200).json({ 
      message: "Kirish muvaffaqiyatli",
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server xatosi yuz berdi." });
  }
});

// Get User Stats
app.get('/api/stats/:userId', async (req, res) => {
  try {
    let stats = await UserStats.findOne({ userId: req.params.userId });
    
    // Agar statistika topilmasa (eski userlar uchun), yangi yaratamiz
    if (!stats) {
       stats = new UserStats({ userId: req.params.userId });
       await stats.save();
    }
    
    res.json(stats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Statistikani olishda xatolik." });
  }
});

// Update User Stats (Increment)
app.post('/api/stats/update', async (req, res) => {
  try {
    const { userId, action } = req.body;
    
    const updateFields = { lastActive: Date.now() };
    
    if (action === 'question') {
      updateFields.$inc = { questionsAsked: 1 };
    } else if (action === 'doc') {
      updateFields.$inc = { docsGenerated: 1 };
    } else if (action === 'quiz') {
      updateFields.$inc = { quizzesPassed: 1 };
    }

    // $inc operatori raqamlarni oshirish uchun ishlatiladi
    const updatedStats = await UserStats.findOneAndUpdate(
      { userId }, 
      action === 'question' || action === 'doc' || action === 'quiz' 
        ? { $inc: updateFields.$inc, lastActive: Date.now() }
        : { lastActive: Date.now() },
      { new: true, upsert: true }
    );

    res.json(updatedStats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Statistikani yangilashda xatolik." });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});