import mongoose from 'mongoose';
import { AdapterType, RunStatus, Severity } from '@ao/shared';
import { cleanJSON } from './toJSON.js';

// Shape matches adapter.contract.js createNormalizedFinding().
const findingSchema = new mongoose.Schema(
  {
    toolName: { type: String, required: true },
    category: { type: String, required: true },
    severity: { type: String, enum: Object.values(Severity), required: true },
    title: { type: String, required: true },
    evidence: { type: String, default: '' },
    remediation: { type: String, default: '' },
    ruleId: { type: String, default: null },
  },
  { _id: false },
);

const testRunSchema = new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, ref: 'Target', required: true },
    targetUrl: { type: String, required: true },
    adapterType: { type: String, enum: Object.values(AdapterType), required: true },
    config: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: { type: String, enum: Object.values(RunStatus), default: RunStatus.QUEUED },
    idempotencyKey: { type: String, required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    cancelRequested: { type: Boolean, default: false },

    // Written by Alok's worker (state machine + fencing). The API never sets these
    // except to initialise them.
    attemptToken: { type: String, default: null },
    attemptCount: { type: Number, default: 0 },
    workerId: { type: String, default: null },
    heartbeatAt: { type: Date, default: null },

    findings: { type: [findingSchema], default: [] },
    error: {
      type: new mongoose.Schema({ code: String, message: String }, { _id: false }),
      default: null,
    },
    startedAt: { type: Date, default: null },
    finishedAt: { type: Date, default: null },
  },
  { timestamps: true, minimize: false, toJSON: cleanJSON(['attemptToken']) },
);

// Idempotent run creation: one run per (project, client-generated key).
testRunSchema.index({ projectId: 1, idempotencyKey: 1 }, { unique: true });
// Dashboard listing.
testRunSchema.index({ projectId: 1, createdAt: -1 });
// Alok's stale-run sweeper: RUNNING runs with an old heartbeat.
testRunSchema.index({ status: 1, heartbeatAt: 1 });

export const TestRun = mongoose.models.TestRun ?? mongoose.model('TestRun', testRunSchema);
