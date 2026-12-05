import mongoose from 'mongoose';
import { cleanJSON } from './toJSON.js';

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 2000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true, toJSON: cleanJSON() },
);

export const Project = mongoose.models.Project ?? mongoose.model('Project', projectSchema);
