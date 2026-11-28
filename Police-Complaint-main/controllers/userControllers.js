const path = require('path');
const JWT = require('jsonwebtoken');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { userModel } = require('../models/userSchema');
const { userComplaint } = require('../models/userComplaint');
const police = require('../models/Police');

const accountSid = process.env.ACCOUNT_SID || process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.AUTH_TOKEN;
const secretKey = process.env.SECRET_KEY || 'police_complaint_dev_secret';

let client;
try {
    if (accountSid && accountSid.startsWith('AC') && authToken) {
        client = require('twilio')(accountSid, authToken);
    } else {
        console.warn('WARNING: Twilio ACCOUNT_SID is missing or invalid (must start with AC). SMS notifications will be disabled.');
    }
} catch (error) {
    console.error('Failed to initialize Twilio client:', error.message);
}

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
            if (err) {
                reject(err);
            } else {
                resolve(token);
            }
        });
    });
}

function parseCoordinatePair(raw) {
    if (!Array.isArray(raw) || raw.length !== 2) {
        return null;
    }
    const lng = Number(raw[0]);
    const lat = Number(raw[1]);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
        return null;
    }
    if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
        return null;
    }
    return [lng, lat];
}

// Signup function for citizen/public users
async function postUserDB(req, res) {
    try {
        const { name, user_id, role, email, Phone_number, Password, confirmPassword } = req.body;
        const userPost = await userModel.create({
            name,
            user_id,
            role: role || 'public',
            email,
            Phone_number,
            Password,
            confirmPassword,
        });

        const token = await signToken({
            user_id: userPost.user_id,
            username: userPost.name,
            email: userPost.email,
            role: userPost.role,
        });

        res.cookie('loggedin', token, getCookieOptions(req));
        return res.status(200).json({
            message: 'User created successfully',
            user: {
                _id: userPost._id,
                name: userPost.name,
                user_id: userPost.user_id,
                role: userPost.role,
                email: userPost.email,
                Phone_number: userPost.Phone_number,
            },
        });
    } catch (err) {
        console.error('Error creating user:', err.message);
        return res.status(400).json({
            message: err.message || 'Error creating user',
            error: err.message,
        });
    }
}

// Login function for user
async function login(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        const user = await userModel.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (password !== user.Password) {
            return res.status(400).json({ message: 'Incorrect password' });
        }

        const token = await signToken({
            user_id: user.user_id,
            username: user.name,
            email: user.email,
            role: user.role,
        });

        await senSMS(user.Phone_number);

        res.cookie('loggedin', token, getCookieOptions(req));
        return res.status(200).json({
            message: 'User logged in successfully',
            user: {
                name: user.name,
                user_id: user.user_id,
                email: user.email,
                role: user.role,
                Phone_number: user.Phone_number,
            },
        });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

function getCurrentUser(req, res) {
    const token = req.cookies.loggedin;
    if (!token) {
        return res.status(200).json({ authenticated: false, user: null });
    }
    JWT.verify(token, secretKey, (err, decoded) => {
        if (err) {
            return res.status(200).json({ authenticated: false, user: null });
        }
        return res.status(200).json({ authenticated: true, user: decoded });
    });
}

// Render complaint workspace
function main(req, res) {
    res.sendFile(path.join(__dirname, '../views/main.html'));
}

// Auth middleware for protected routes
function protectRoute(req, res, next) {
    const token = req.cookies.loggedin;
    if (token) {
        JWT.verify(token, secretKey, (err, decoded) => {
            if (err) {
                return res.status(401).sendFile(path.join(__dirname, '..', 'views', 'error.html'));
            }
            req.user = decoded;
            next();
        });
    } else {
        return res.status(401).sendFile(path.join(__dirname, '..', 'views', 'error.html'));
    }
}

async function userReport(req, res) {
    try {
        const { phoneNumber, complaint, category, coordinates } = req.body;
        const parsedCoords = parseCoordinatePair(coordinates);

        if (!phoneNumber || !complaint || !parsedCoords) {
            return res.status(400).json({
                message: 'Invalid input data format. Provide phone number, complaint, and valid [longitude, latitude] coordinates.',
            });
        }

        const userPost = await userComplaint.create({
            phone_number: phoneNumber,
            category: category || 'General Incident',
            complaint,
            location: {
                type: 'Point',
                coordinates: parsedCoords,
            },
        });

        res.cookie('userPost', parsedCoords, getCookieOptions(req));

        const nearbyPolice = await findNearbyPolice(parsedCoords[0], parsedCoords[1]);

        const io = req.app.get('io');
        if (io) {
            io.emit('new-complaint', userPost);
        }

        return res.status(200).json({
            message: 'Complaint Posted',
            user: userPost,
            nearbyPolice,
        });
    } catch (err) {
        console.error('Error creating Complaint:', err.message);
        return res.status(400).json({
            message: 'Error creating Complaint',
            error: err.message,
        });
    }
}

async function DateandTime() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
    });

    const date = now.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });

    return `You are logged in now at ${time} and ${date}.`;
}

async function senSMS(phno) {
    if (!client || !phno) {
        return;
    }
    const phoneNumber = phno.startsWith('+') ? phno : `+91${phno}`;
    const body = await DateandTime();
    try {
        await client.messages.create({
            from: process.env.PH_NO,
            to: phoneNumber,
            body,
        });
    } catch (err) {
        console.error('Twilio SMS error:', err.message);
    }
}

async function findNearbyPolice(longitude, latitude) {
    return police.aggregate([
        {
            $geoNear: {
                near: { type: 'Point', coordinates: [longitude, latitude] },
                distanceField: 'distance',
                maxDistance: 100000,
                spherical: true,
                query: { occupied: false },
                includeLocs: 'location',
                uniqueDocs: true,
            },
        },
        {
            $project: {
                password: 0,
            },
        },
    ]);
}

async function nearPolicePosted(req, res) {
    try {
        let coords = null;

        if (req.query.lng !== undefined && req.query.lat !== undefined) {
            coords = parseCoordinatePair([req.query.lng, req.query.lat]);
        } else if (req.query.coordinates) {
            coords = parseCoordinatePair(req.query.coordinates);
        } else if (req.cookies.userPost) {
            coords = parseCoordinatePair(req.cookies.userPost);
        }

        if (coords) {
            const nearbyPolice = await findNearbyPolice(coords[0], coords[1]);
            return res.json(nearbyPolice);
        }

        const allAvailable = await police.find({ occupied: false }, { password: 0 }).lean();
        return res.json(allAvailable);
    } catch (error) {
        console.error('Error fetching nearby police:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

async function listComplaints(req, res) {
    try {
        const complaints = await userComplaint.find().sort({ createdAt: -1 }).limit(50).lean();
        return res.status(200).json(complaints);
    } catch (error) {
        console.error('Error fetching complaints:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

async function updateComplaintStatus(req, res) {
    try {
        const { id } = req.params;
        const { status } = req.body;
        if (!['Open', 'Dispatched', 'Resolved'].includes(status)) {
            return res.status(400).json({ message: 'Invalid complaint status' });
        }
        const updated = await userComplaint.findByIdAndUpdate(id, { status }, { new: true });
        if (!updated) {
            return res.status(404).json({ message: 'Complaint not found' });
        }
        const io = req.app.get('io');
        if (io) {
            io.emit('complaint-updated', updated);
        }
        return res.status(200).json(updated);
    } catch (error) {
        console.error('Error updating complaint status:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

async function getSystemStats(req, res) {
    try {
        const [totalOfficers, activeOfficers, availableOfficers, totalComplaints, openComplaints] = await Promise.all([
            police.countDocuments(),
            police.countDocuments({ isLoggedin: true }),
            police.countDocuments({ occupied: false }),
            userComplaint.countDocuments(),
            userComplaint.countDocuments({ status: 'Open' }),
        ]);
        return res.status(200).json({
            totalOfficers,
            activeOfficers,
            availableOfficers,
            totalComplaints,
            openComplaints,
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = {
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
};
