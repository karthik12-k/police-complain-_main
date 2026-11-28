const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const { getMailer } = require('../utils/mailer');
const {
  postUserDB,
  login,
  getCurrentUser,
  main,
  protectRoute,
  userReport,
  nearPolicePosted,
  listComplaints,
  updateComplaintStatus,
  getSystemStats,
} = require('../controllers/userControllers');

const userRouter = express.Router();
userRouter.use(express.json());
userRouter.use(cookieParser());
userRouter.use(express.static(path.join(__dirname, '..', 'views')));

userRouter.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/signup.html'));
});

userRouter.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/login.html'));
});

userRouter.get('/me', getCurrentUser);

userRouter.get('/logout', (req, res) => {
  res.clearCookie('loggedin');
  res.clearCookie('isloggedin');
  res.status(200).json({ message: 'Logout successful' });
});

userRouter.post('/logout', (req, res) => {
  res.clearCookie('loggedin');
  res.clearCookie('isloggedin');
  res.status(200).json({ message: 'Logout successful' });
});

userRouter.post('/send-mail', (req, res) => {
  const { email, subject } = req.body;
  if (!email || !subject) {
    return res.status(400).json({ message: 'Email and message are required' });
  }
  getMailer(email, subject);
  return res.status(200).json({ message: 'Feedback sent!' });
});

userRouter.get('/nearPolicePost', nearPolicePosted);
userRouter.post('/register', postUserDB);
userRouter.post('/loggedin', login);
userRouter.get('/main', protectRoute, main);
userRouter.post('/complaint', userReport);
userRouter.get('/complaints', listComplaints);
userRouter.patch('/complaints/:id/status', updateComplaintStatus);
userRouter.get('/stats', getSystemStats);

userRouter.get('/nearbyPolice', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/nearbyPolice.html'));
});

module.exports = userRouter;
