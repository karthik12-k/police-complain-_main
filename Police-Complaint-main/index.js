const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const bodyParser = require('body-parser');
const cookieParser = require('cookie-parser');
const http = require('http');
const { Server } = require('socket.io');
const policeRoutes = require('./routes/policeRoute');
const userRouter = require('./routes/userRouter');
const connectDB = require('./models/db');
const Police = require('./models/Police');

const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer);

app.set('trust proxy', 1);
app.set('io', io);

// Connect to the database
connectDB();

// Middleware
app.use(cookieParser());
app.use(bodyParser.json());
app.use(express.json());
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api', userRouter);
app.use('/police', policeRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'home.html'));
});

app.get('/police-waiting', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'policeliveupdatation.html'));
});

app.get('/police/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'policeliveupdatation.html'));
});

// Function to update police location
async function updateLocation(data) {
  try {
    if (!data || !data.user_id || !data.location || !Array.isArray(data.location.coordinates)) {
      return null;
    }
    const lng = Number(data.location.coordinates[0]);
    const lat = Number(data.location.coordinates[1]);
    if (!Number.isFinite(lng) || !Number.isFinite(lat)) {
      return null;
    }
    const updated = await Police.findOneAndUpdate(
      { user_id: data.user_id },
      { location: { type: 'Point', coordinates: [lng, lat] }, isLoggedin: true },
      { new: true, projection: { password: 0 } }
    );
    if (updated) {
      io.emit('police:updated', updated);
    }
    return updated;
  } catch (error) {
    console.error('Error updating location:', error);
    return null;
  }
}

// WebSocket connection
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  socket.on('message', async (data) => {
    await updateLocation(data);
  });
  socket.on('police:location', async (data) => {
    await updateLocation(data);
  });
});

// Start the server
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`Server is listening on port ${PORT}`);
});
