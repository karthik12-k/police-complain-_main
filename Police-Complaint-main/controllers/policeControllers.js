const path = require('path');
const JWT = require('jsonwebtoken');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const police = require('../models/Police');

const secretKey = process.env.SECRET_KEY || 'police_complaint_dev_secret';

function getCookieOptions(req, maxAge = 3600000) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https';
  return {
    maxAge,
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isHttps),
  };
}

function signToken(payload) {
  return new Promise((resolve, reject) => {
    JWT.sign(payload, secretKey, { expiresIn: '24h' }, (err, token) => {
      if (err) reject(err);
      else resolve(token);
    });
  });
}

// Police signup
async function postpoliceDB(req, res) {
  try {
    const { user_id, password, confirmPassword, location } = req.body;

    if (!user_id || !password) {
      return res.status(400).json({ message: 'User ID and password are required' });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        message: 'Passwords do not match'
      });
    }

    const safeLocation = location && Array.isArray(location.coordinates) && location.coordinates.length === 2
      ? { type: 'Point', coordinates: [Number(location.coordinates[0]), Number(location.coordinates[1])] }
      : { type: 'Point', coordinates: [0, 0] };

    const policePost = await police.create({
      user_id,
      occupied: false,
      password,
      isLoggedin: false,
      location: safeLocation
    });

    const token = await signToken({ user_id: policePost.user_id });
    res.cookie('policeLogin', token, getCookieOptions(req));

    return res.status(200).json({
      message: 'Police created successfully',
      police: {
        _id: policePost._id,
        user_id: policePost.user_id,
        occupied: policePost.occupied,
        isLoggedin: policePost.isLoggedin,
        location: policePost.location,
      }
    });
  } catch (err) {
    console.error('Error creating Police:', err.message);
    return res.status(400).json({
      message: err.message || 'Error creating Police',
      error: err.message
    });
  }
}

// Police login
async function PoliceLogin(req, res) {
  try {
    const { user_id, password, location } = req.body;

    if (!user_id || !location || !password || !Array.isArray(location.coordinates) || location.coordinates.length !== 2) {
      return res.status(400).json({
        message: 'Invalid input data format'
      });
    }

    const policePost = await police.findOne({ user_id, password });
    if (!policePost) {
      return res.status(400).json({
        message: 'Invalid Police ID or password',
        user: null
      });
    }

    policePost.isLoggedin = true;
    policePost.location = {
      type: 'Point',
      coordinates: [Number(location.coordinates[0]), Number(location.coordinates[1])],
    };
    await policePost.save();

    const token = await signToken({ user_id: policePost.user_id });
    res.cookie('policeLogin', token, getCookieOptions(req));

    const io = req.app.get('io');
    if (io) {
      io.emit('police:updated', {
        user_id: policePost.user_id,
        occupied: policePost.occupied,
        isLoggedin: policePost.isLoggedin,
        location: policePost.location,
      });
    }

    return res.status(200).json({
      message: 'Police logged in successfully',
      user: {
        _id: policePost._id,
        user_id: policePost.user_id,
        occupied: policePost.occupied,
        isLoggedin: policePost.isLoggedin,
        location: policePost.location,
      }
    });
  } catch (err) {
    console.error('Error logging in Police:', err.message);
    return res.status(400).json({
      message: 'Error logging in Police',
      error: err.message
    });
  }
}

// Police logout
async function PoliceLogout(req, res) {
  try {
    const { user_id, password } = req.body;

    if (!user_id || !password) {
      return res.status(400).json({
        message: 'User ID and password are required'
      });
    }

    const person = await police.findOne({ user_id, password });
    if (!person) {
      return res.status(400).json({
        message: 'Invalid Police ID or password'
      });
    }

    person.isLoggedin = false;
    await person.save();
    res.clearCookie('policeLogin');

    const io = req.app.get('io');
    if (io) {
      io.emit('police:updated', {
        user_id: person.user_id,
        occupied: person.occupied,
        isLoggedin: person.isLoggedin,
        location: person.location,
      });
    }

    return res.status(200).json({
      message: 'Police logged out successfully'
    });
  } catch (err) {
    console.error('Error logging out Police:', err.message);
    return res.status(400).json({
      message: 'Error logging out Police',
      error: err.message
    });
  }
}

async function getCurrentPolice(req, res) {
  try {
    const token = req.cookies.policeLogin;
    if (!token) {
      return res.status(200).json({ authenticated: false, police: null });
    }
    const decoded = JWT.verify(token, secretKey);
    const officer = await police.findOne({ user_id: decoded.user_id }, { password: 0 }).lean();
    if (!officer) {
      return res.status(200).json({ authenticated: false, police: null });
    }
    return res.status(200).json({ authenticated: true, police: officer });
  } catch {
    return res.status(200).json({ authenticated: false, police: null });
  }
}

async function togglePoliceStatus(req, res) {
  try {
    const { user_id, occupied } = req.body;
    if (!user_id || typeof occupied !== 'boolean') {
      return res.status(400).json({ message: 'user_id and boolean occupied are required' });
    }
    const officer = await police.findOneAndUpdate(
      { user_id },
      { occupied },
      { new: true, projection: { password: 0 } }
    );
    if (!officer) {
      return res.status(404).json({ message: 'Police officer not found' });
    }
    const io = req.app.get('io');
    if (io) {
      io.emit('police:updated', officer);
    }
    return res.status(200).json(officer);
  } catch (err) {
    console.error('Error toggling police status:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

async function listPoliceOfficers(req, res) {
  try {
    const officers = await police.find({}, { password: 0 }).lean();
    return res.status(200).json(officers);
  } catch (err) {
    console.error('Error listing police officers:', err.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
}

module.exports = {
  PoliceLogin,
  PoliceLogout,
  postpoliceDB,
  getCurrentPolice,
  togglePoliceStatus,
  listPoliceOfficers,
};
