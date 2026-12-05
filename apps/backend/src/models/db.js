import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

export async function connectDB() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing in .env');
  }

  if (mongoose.connection.readyState === 1) return;

  await mongoose.connect(mongoUri);
  console.log('[MongoDB] Connected to Atlas successfully!');
}