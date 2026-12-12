import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config();

if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is not set. Create server/.env (see .env.example) and start the server again.');
  process.exit(1);
}
if (!process.env.GEMINI_API_KEY) {
  console.warn('GEMINI_API_KEY is not set: quiz generation and grading of written answers will fail.');
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to DB');
} catch (err) {
  // Better to stop loudly than to run a server that can't do anything.
  console.error('MongoDB connection error:', err.message);
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
createApp().listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
