const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/finance_dashboard';

async function connectDb() {
  if (mongoose.connection.readyState >= 1) return;
  await mongoose.connect(MONGO_URI);
  console.log(`  ✓ MongoDB connected: ${MONGO_URI}`);
}

async function closeDb() {
  await mongoose.disconnect();
}

module.exports = { connectDb, closeDb };
