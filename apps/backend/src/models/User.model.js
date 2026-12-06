import mongoose from 'mongoose';
import { Role } from '@ao/shared';
import { cleanJSON } from './toJSON.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: Object.values(Role), default: Role.TESTER },
  },
  { timestamps: true, toJSON: cleanJSON(['passwordHash']) },
);

export const User = mongoose.models.User ?? mongoose.model('User', userSchema);
