import { Router } from 'express';
import { AdapterType, ErrorCode, Role, RunStatus, TERMINAL_STATUSES, validateCreateRunRequest } from '@ao/shared';
import { Project, Target, TestRun } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateObjectIdParams } from '../middleware/validate.middleware.js';
import { assertSafeUrl } from '../middleware/ssrf.middleware.js';
import { HttpError, badRequest, notFound } from '../middleware/error.middleware.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

export function runRoutes(config, { producer }) {
  const router = Router();
  router.use(requireAuth(config.jwtSecret));
  const canRun = requireRole(Role.TESTER, Role.ADMIN);

  router.get('/', async (req, res) => {
    const filter = {};
    if (req.query.projectId) {
      if (!OBJECT_ID.test(req.query.projectId)) throw badRequest('Invalid projectId');
      filter.projectId = req.query.projectId;
    }
    if (req.query.status) {
      if (!Object.values(RunStatus).includes(req.query.status)) throw badRequest('Invalid status');
      filter.status = req.query.status;
    }
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
    const runs = await TestRun.find(filter).select('-findings').sort({ createdAt: -1 }).limit(limit);
    res.json({ runs: runs.map((r) => r.toJSON()) });
  });

  router.get('/:id', validateObjectIdParams('id'), async (req, res) => {
    const run = await TestRun.findById(req.params.id);
    if (!run) throw notFound('Run');
    res.json({ run: run.toJSON() });
  });

  /**
   * Idempotent run creation.
   * 201 = new run queued; 200 = same idempotencyKey seen before, existing run returned.
   */
  router.post('/', canRun, validateBody(validateCreateRunRequest), async (req, res) => {
    const { projectId, targetId, adapterType, config: runConfig = {}, idempotencyKey } = req.body;
    if (!OBJECT_ID.test(projectId) || !OBJECT_ID.test(targetId)) throw badRequest('Invalid projectId or targetId');

    const replay = async (existing) => {
      if (String(existing.targetId) !== targetId || existing.adapterType !== adapterType) {
        throw new HttpError(409, ErrorCode.CONFLICT, 'idempotencyKey was already used for a different run');
      }
      // Covers a crash between saving the run and enqueueing it; jobId dedupes.
      if (existing.status === RunStatus.QUEUED) await producer.enqueueRun(existing);
      return res.status(200).json({ run: existing.toJSON(), idempotentReplay: true });
    };

    const existing = await TestRun.findOne({ projectId, idempotencyKey });
    if (existing) return replay(existing);

    const [project, target] = await Promise.all([
      Project.exists({ _id: projectId }),
      Target.findOne({ _id: targetId, projectId }),
    ]);
    if (!project) throw notFound('Project');
    if (!target) throw notFound('Target');

    // Re-check at execution time: DNS may have changed since the target was saved.
    const { url } = await assertSafeUrl(target.url);

    // Semgrep clones a repository from the worker, so its URL gets the same SSRF check.
    if (adapterType === AdapterType.SEMGREP) {
      runConfig.repoUrl = (await assertSafeUrl(runConfig.repoUrl)).url;
    }

    let run;
    try {
      run = await TestRun.create({
        projectId,
        targetId,
        targetUrl: url,
        adapterType,
        config: runConfig,
        idempotencyKey,
        createdBy: req.user.id,
      });
    } catch (err) {
      if (err?.code === 11000) {
        // A concurrent request with the same key won the race.
        const winner = await TestRun.findOne({ projectId, idempotencyKey });
        if (winner) return replay(winner);
      }
      throw err;
    }

    try {
      await producer.enqueueRun(run);
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') console.error('[api] enqueue failed', err);
      await TestRun.updateOne(
        { _id: run._id, status: RunStatus.QUEUED },
        { status: RunStatus.FAILED, finishedAt: new Date(), error: { code: ErrorCode.INTERNAL_ERROR, message: 'Queue unavailable' } },
      );
      throw new HttpError(503, ErrorCode.INTERNAL_ERROR, 'Job queue unavailable, please retry');
    }

    res.status(201).json({ run: run.toJSON(), idempotentReplay: false });
  });

  /**
   * Cancel. QUEUED runs are cancelled immediately (200). RUNNING runs get
   * cancelRequested=true and the worker aborts cooperatively (202).
   */
  router.post('/:id/cancel', canRun, validateObjectIdParams('id'), async (req, res) => {
    const id = req.params.id;

    const cancelledNow = await TestRun.findOneAndUpdate(
      { _id: id, status: RunStatus.QUEUED },
      { status: RunStatus.CANCELLED, cancelRequested: true, finishedAt: new Date() },
      { returnDocument: 'after' },
    );
    if (cancelledNow) {
      await producer.removeRun(id).catch(() => false);
      return res.status(200).json({ run: cancelledNow.toJSON() });
    }

    const running = await TestRun.findOneAndUpdate(
      { _id: id, status: RunStatus.RUNNING },
      { cancelRequested: true },
      { returnDocument: 'after' },
    );
    if (running) return res.status(202).json({ run: running.toJSON() });

    const run = await TestRun.findById(id);
    if (!run) throw notFound('Run');
    if (run.status === RunStatus.CANCELLED) return res.status(200).json({ run: run.toJSON() });
    if (TERMINAL_STATUSES.includes(run.status)) {
      throw new HttpError(409, ErrorCode.INVALID_STATE, `Run already ${run.status}`);
    }
    throw new HttpError(409, ErrorCode.INVALID_STATE, 'Run changed state, retry');
  });

  return router;
}
