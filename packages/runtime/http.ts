import Fastify, { type FastifyRequest } from 'fastify';
import type { Database } from './database.js';
import { AppError, verifyAssertion, type Principal } from './security.js';

export function createService(name: string, db?: Database) {
  const app = Fastify({ bodyLimit: 262144, logger: false, requestTimeout: 15000, ajv: { customOptions: { removeAdditional: false } } });
  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) return reply.status(error.status).send({ error: { code: error.code, message: error.message, requestId: request.id } });
    if (error && typeof error === 'object' && 'validation' in error && error.validation) return reply.status(400).send({ error: { code: 'INVALID_INPUT', message: 'Dữ liệu chưa hợp lệ.', requestId: request.id } });
    app.log.error({ error, requestId: request.id }, 'request failed');
    return reply.status(500).send({ error: { code: 'INTERNAL_ERROR', message: 'Không thể xử lý lúc này.', requestId: request.id } });
  });
  app.get('/health/live', async () => ({ data: { service: name, status: 'alive' } }));
  app.get('/health/ready', async () => {
    if (db) await db.query('SELECT 1');
    return { data: { service: name, status: 'ready' } };
  });
  return app;
}
export function principalOf(request: FastifyRequest, secret: string): Principal {
  const header = request.headers.authorization;
  const principal = typeof header === 'string' && header.startsWith('Bearer ') ? verifyAssertion(header.slice(7), secret) : null;
  if (!principal) throw new AppError(401, 'UNAUTHENTICATED', 'Vui lòng đăng nhập.');
  return principal;
}
export function requireRole(principal: Principal, role: 'admin' | 'editor'): void {
  if (principal.role !== 'admin' && principal.role !== role) throw new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện thao tác này.');
}
export const objectSchema = (properties: Record<string, unknown>, required = Object.keys(properties)) => ({ type: 'object', additionalProperties: false, properties, required });
export const stringSchema = (maxLength = 2000, minLength = 1) => ({ type: 'string', minLength, maxLength });
