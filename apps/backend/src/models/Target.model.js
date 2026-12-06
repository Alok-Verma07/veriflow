import mongoose from 'mongoose';
import { cleanJSON } from './toJSON.js';

const targetSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    label: { type: String, default: '', maxlength: 120 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true, toJSON: cleanJSON() },
);

targetSchema.index({ projectId: 1, url: 1 }, { unique: true });

export const Target = mongoose.models.Target ?? mongoose.model('Target', targetSchema);
