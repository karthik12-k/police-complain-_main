const express = require('express');
const router = express.Router();
const path = require('path');
const cookieParser = require('cookie-parser');
const {
  PoliceLogin,
  PoliceLogout,
  postpoliceDB,
  getCurrentPolice,
  togglePoliceStatus,
  listPoliceOfficers,
} = require('../controllers/policeControllers');

router.use(cookieParser());
router.use('/public', express.static(path.join(__dirname, '..', 'public')));

router.post('/login', PoliceLogin);
router.post('/logout', PoliceLogout);
router.post('/signup', postpoliceDB);
router.get('/me', getCurrentPolice);
router.post('/status', togglePoliceStatus);
router.get('/all', listPoliceOfficers);

router.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/policeSignup.html'));
});

router.get('/logout-page', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/policeLogout.html'));
});

router.get('/login-page', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/policeLogin.html'));
});

module.exports = router;
