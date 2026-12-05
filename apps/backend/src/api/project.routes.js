import { Router } from 'express';
import { ErrorCode, Role, RunStatus, validateAddTargetRequest, validateCreateProjectRequest } from '@ao/shared';
import { Project, Target, TestRun } from '../models/index.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { validateBody, validateObjectIdParams } from '../middleware/validate.middleware.js';
import { ssrfGuard } from '../middleware/ssrf.middleware.js';
import { HttpError, notFound } from '../middleware/error.middleware.js';

export function projectRoutes(config) {
  const router = Router();
  router.use(requireAuth(config.jwtSecret));
  const adminOnly = requireRole(Role.ADMIN);

  router.get('/', async (req, res) => {
    const projects = await Project.find().sort({ createdAt: -1 }).lean();
    const counts = await Target.aggregate([{ $group: { _id: '$projectId', n: { $sum: 1 } } }]);
    const byId = new Map(counts.map((c) => [String(c._id), c.n]));
    res.json({
      projects: projects.map(({ _id, __v, ...p }) => ({ id: String(_id), ...p, targetCount: byId.get(String(_id)) ?? 0 })),
    });
  });

  router.get('/:id', validateObjectIdParams('id'), async (req, res) => {
    const project = await Project.findById(req.params.id);
    if (!project) throw notFound('Project');
    const targets = await Target.find({ projectId: project._id }).sort({ createdAt: 1 });
    res.json({ project: { ...project.toJSON(), targets: targets.map((t) => t.toJSON()) } });
  });

  router.post('/', adminOnly, validateBody(validateCreateProjectRequest), async (req, res) => {
    const project = await Project.create({
      name: req.body.name.trim(),
      description: req.body.description ?? '',
      createdBy: req.user.id,
    });
    res.status(201).json({ project: project.toJSON() });
  });

  router.delete('/:id', adminOnly, validateObjectIdParams('id'), async (req, res) => {
    const project = await Project.findById(req.params.id);
    if (!project) throw notFound('Project');
    const active = await TestRun.exists({ projectId: project._id, status: { $in: [RunStatus.QUEUED, RunStatus.RUNNING] } });
    if (active) throw new HttpError(409, ErrorCode.INVALID_STATE, 'Cancel active runs before deleting this project');
    await Promise.all([
      Target.deleteMany({ projectId: project._id }),
      TestRun.deleteMany({ projectId: project._id }),
      project.deleteOne(),
    ]);
    res.status(204).end();
  });

  // SSRF check happens before the DB is touched.
  router.post(
    '/:id/targets',
    adminOnly,
    validateObjectIdParams('id'),
    validateBody(validateAddTargetRequest),
    ssrfGuard((req) => req.body.url),
    async (req, res) => {
      const project = await Project.findById(req.params.id);
      if (!project) throw notFound('Project');
      try {
        const target = await Target.create({
          projectId: project._id,
          url: req.safeUrl,
          label: req.body.label ?? '',
          createdBy: req.user.id,
        });
        res.status(201).json({ target: target.toJSON() });
      } catch (err) {
        if (err?.code === 11000) throw new HttpError(409, ErrorCode.CONFLICT, 'Target already registered for this project');
        throw err;
      }
    },
  );

  router.delete('/:id/targets/:targetId', adminOnly, validateObjectIdParams('id', 'targetId'), async (req, res) => {
    const result = await Target.deleteOne({ _id: req.params.targetId, projectId: req.params.id });
    if (result.deletedCount === 0) throw notFound('Target');
    res.status(204).end();
  });

  return router;
}
