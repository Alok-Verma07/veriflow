import swaggerUi from 'swagger-ui-express';
import { AdapterType, ErrorCode, Role, RunStatus, Severity } from '@ao/shared';

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema) => ({ content: { 'application/json': { schema } } });
const err = (description) => ({ description, ...json(ref('Error')) });
const idParam = (name) => ({ name, in: 'path', required: true, schema: { type: 'string', pattern: '^[a-f0-9]{24}$' } });
const secured = [{ bearerAuth: [] }];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Assurance Orchestrator API',
    version: '1.0.0',
    description: 'Control plane: JWT auth, RBAC (ADMIN / TESTER), SSRF-guarded targets and idempotent test-run scheduling.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            required: ['code', 'message'],
            properties: { code: { type: 'string', enum: Object.values(ErrorCode) }, message: { type: 'string' }, details: {} },
          },
        },
      },
      User: {
        type: 'object',
        properties: { id: { type: 'string' }, email: { type: 'string' }, role: { type: 'string', enum: Object.values(Role) } },
      },
      AuthResponse: { type: 'object', properties: { token: { type: 'string' }, user: ref('User') } },
      Credentials: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
          role: { type: 'string', enum: Object.values(Role), description: 'Honoured only when an Admin calls register' },
        },
      },
      Target: {
        type: 'object',
        properties: { id: { type: 'string' }, projectId: { type: 'string' }, url: { type: 'string' }, label: { type: 'string' }, createdAt: { type: 'string', format: 'date-time' } },
      },
      Project: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          targets: { type: 'array', items: ref('Target') },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Finding: {
        type: 'object',
        properties: {
          toolName: { type: 'string' },
          category: { type: 'string' },
          severity: { type: 'string', enum: Object.values(Severity) },
          title: { type: 'string' },
          evidence: { type: 'string' },
          remediation: { type: 'string' },
          ruleId: { type: 'string', nullable: true },
        },
      },
      Run: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          projectId: { type: 'string' },
          targetId: { type: 'string' },
          targetUrl: { type: 'string' },
          adapterType: { type: 'string', enum: Object.values(AdapterType) },
          config: { type: 'object' },
          status: { type: 'string', enum: Object.values(RunStatus) },
          cancelRequested: { type: 'boolean' },
          attemptCount: { type: 'integer' },
          findings: { type: 'array', items: ref('Finding') },
          error: { type: 'object', nullable: true, properties: { code: { type: 'string' }, message: { type: 'string' } } },
          createdAt: { type: 'string', format: 'date-time' },
          startedAt: { type: 'string', format: 'date-time', nullable: true },
          finishedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      CreateRun: {
        type: 'object',
        required: ['projectId', 'targetId', 'adapterType', 'idempotencyKey'],
        properties: {
          projectId: { type: 'string' },
          targetId: { type: 'string' },
          adapterType: { type: 'string', enum: Object.values(AdapterType) },
          config: {
            type: 'object',
            description: 'Tool options. TRIVY: { scanTarget: image }. SEMGREP: { repoUrl: https git URL (required), ruleset?: "p/default", ref?: branch }. '
              + 'ZAP: { spiderMinutes?: 1-10 }. K6: { vus?: 1-50, durationSeconds?: 5-120, p95Ms?: 50-60000 }. PLAYWRIGHT: {}.',
            example: { repoUrl: 'https://github.com/OWASP/NodeGoat', ruleset: 'p/default' },
          },
          idempotencyKey: { type: 'string', format: 'uuid', description: 'Client-generated per submission; retries reuse it' },
        },
      },
    },
  },
  paths: {
    '/api/health': { get: { tags: ['System'], summary: 'Liveness check', responses: { 200: { description: 'OK' } } } },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account (first account becomes ADMIN)',
        requestBody: { required: true, ...json(ref('Credentials')) },
        responses: { 201: { description: 'Created', ...json(ref('AuthResponse')) }, 400: err('Invalid body'), 403: err('Registration closed'), 409: err('Email taken') },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a JWT',
        requestBody: { required: true, ...json(ref('Credentials')) },
        responses: { 200: { description: 'OK', ...json(ref('AuthResponse')) }, 401: err('Bad credentials') },
      },
    },
    '/api/auth/me': {
      get: { tags: ['Auth'], security: secured, summary: 'Current user', responses: { 200: { description: 'OK' }, 401: err('Not logged in') } },
    },
    '/api/projects': {
      get: { tags: ['Projects'], security: secured, summary: 'List projects', responses: { 200: { description: 'OK' } } },
      post: {
        tags: ['Projects'],
        security: secured,
        summary: 'Create project (ADMIN)',
        requestBody: { required: true, ...json({ type: 'object', required: ['name'], properties: { name: { type: 'string' }, description: { type: 'string' } } }) },
        responses: { 201: { description: 'Created', ...json({ type: 'object', properties: { project: ref('Project') } }) }, 403: err('Not an Admin') },
      },
    },
    '/api/projects/{id}': {
      parameters: [idParam('id')],
      get: { tags: ['Projects'], security: secured, summary: 'Project with its targets', responses: { 200: { description: 'OK' }, 404: err('Not found') } },
      delete: { tags: ['Projects'], security: secured, summary: 'Delete project (ADMIN)', responses: { 204: { description: 'Deleted' }, 409: err('Has active runs') } },
    },
    '/api/projects/{id}/targets': {
      parameters: [idParam('id')],
      post: {
        tags: ['Projects'],
        security: secured,
        summary: 'Authorize a target URL (ADMIN, SSRF-guarded)',
        requestBody: { required: true, ...json({ type: 'object', required: ['url'], properties: { url: { type: 'string', example: 'https://example.com' }, label: { type: 'string' } } }) },
        responses: { 201: { description: 'Created' }, 400: err('Invalid URL or SSRF_BLOCKED (private / loopback / metadata address)'), 409: err('Already registered') },
      },
    },
    '/api/projects/{id}/targets/{targetId}': {
      parameters: [idParam('id'), idParam('targetId')],
      delete: { tags: ['Projects'], security: secured, summary: 'Remove target (ADMIN)', responses: { 204: { description: 'Deleted' }, 404: err('Not found') } },
    },
    '/api/runs': {
      get: {
        tags: ['Runs'],
        security: secured,
        summary: 'Recent runs (without findings)',
        parameters: [
          { name: 'projectId', in: 'query', schema: { type: 'string' } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: Object.values(RunStatus) } },
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } },
        ],
        responses: { 200: { description: 'OK' } },
      },
      post: {
        tags: ['Runs'],
        security: secured,
        summary: 'Trigger a run (TESTER or ADMIN, idempotent)',
        requestBody: { required: true, ...json(ref('CreateRun')) },
        responses: {
          201: { description: 'New run queued', ...json({ type: 'object', properties: { run: ref('Run'), idempotentReplay: { type: 'boolean' } } }) },
          200: { description: 'Same idempotencyKey: existing run returned, no new job' },
          400: err('Invalid body or SSRF_BLOCKED'),
          404: err('Project or target not found'),
          409: err('idempotencyKey reused for a different run'),
          503: err('Queue unavailable'),
        },
      },
    },
    '/api/runs/{id}': {
      parameters: [idParam('id')],
      get: { tags: ['Runs'], security: secured, summary: 'Run detail (poll every 2 s while QUEUED/RUNNING)', responses: { 200: { description: 'OK', ...json({ type: 'object', properties: { run: ref('Run') } }) }, 404: err('Not found') } },
    },
    '/api/runs/{id}/cancel': {
      parameters: [idParam('id')],
      post: {
        tags: ['Runs'],
        security: secured,
        summary: 'Cancel a run',
        responses: { 200: { description: 'Cancelled (was QUEUED)' }, 202: { description: 'Cancellation requested (RUNNING)' }, 409: err('Already finished') },
      },
    },
  },
};

export function mountSwagger(app) {
  app.get('/api/docs.json', (req, res) => res.json(openApiSpec));
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'Assurance Orchestrator API' }));
}
