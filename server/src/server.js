import 'dotenv/config';
import http from 'http';
import app from './app.js';
import connectDB from './config/db.js';
import './models/index.js';

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await connectDB();

    const server = http.createServer(app);
    // Socket.IO will be attached to this server in Phase 5

    server.listen(PORT, () => {
      console.log(`KisanSync server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();