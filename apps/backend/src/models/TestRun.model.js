import mongoose from 'mongoose';
import { RunStatus, AdapterType, Severity } from '../../../../packages/shared/src/constants.js';

const FindingSchema = new mongoose.Schema(
  {
    toolName: { type: String, required: true },
    category: { type: String, required: true },
    severity: { type: String, enum: Object.values(Severity), required: true },
    title: { type: String, required: true },
    evidence: { type: String, required: true },
    remediation: { type: String, required: true },
  },
  { _id: false }
);

const TestRunSchema = new mongoose.Schema(
  {
    projectId: { type: String, required: true, index: true },
    targetUrl: { type: String, required: true },
    adapterType: { type: String, enum: Object.values(AdapterType), required: true },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: Object.values(RunStatus),
      default: RunStatus.QUEUED,
      index: true,
    },
    attemptToken: { type: String, default: null },
    attemptCount: { type: Number, default: 0 },
    workerId: { type: String, default: null },
    heartbeatAt: { type: Date, default: null, index: true },
    cancelRequested: { type: Boolean, default: false },
    findings: { type: [FindingSchema], default: [] },
    errorMessage: { type: String, default: null },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const TestRun = mongoose.model('TestRun', TestRunSchema);