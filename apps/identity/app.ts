import type { Database } from '../../packages/runtime/database.js';
import { createService, objectSchema, principalOf, stringSchema } from '../../packages/runtime/http.js';
import { AppError } from '../../packages/runtime/security.js';
import { createIdentityRepository } from './repository.js';

export async function createIdentityApp({ db, secret }: { db: Database; secret: string }) {
  const repository = await createIdentityRepository(db);
  const app = createService('identity', db);
  const credentials = objectSchema({ email: stringSchema(254), password: stringSchema(256, 10) });
  app.post<{ Body: { name: string; email: string; password: string; uiLocale?: string } }>('/v1/auth/register', {
    schema: { body: objectSchema({ name: stringSchema(80), email: stringSchema(254), password: stringSchema(256, 10), uiLocale: { type: 'string', enum: ['vi', 'en', 'zh'] } }, ['name', 'email', 'password']) },
  }, async (request, reply) => reply.status(201).send({ data: await repository.register(request.body) }));
  app.post<{ Body: { email: string; password: string } }>('/v1/auth/login', { schema: { body: credentials } }, async (request) => ({ data: await repository.login(request.body, request.ip) }));
  app.post<{ Body: { token: string } }>('/v1/auth/session', { schema: { body: objectSchema({ token: stringSchema(128) }) } }, async (request) => {
    if (request.headers['x-internal-key'] !== secret) throw new AppError(403, 'FORBIDDEN', 'Internal access required.');
    return { data: await repository.inspect(request.body.token) };
  });
  app.post<{ Body: { token: string } }>('/v1/auth/logout', { schema: { body: objectSchema({ token: stringSchema(128) }) } }, async (request) => {
    await repository.logout(request.body.token);
    return { data: { loggedOut: true } };
  });
  app.get('/v1/me', async (request) => ({ data: await repository.current(principalOf(request, secret)) }));
  app.patch<{ Body: { uiLocale: string; timezone?: string } }>('/v1/me/preferences', { schema: { body: objectSchema({ uiLocale: { type: 'string', enum: ['vi', 'en', 'zh'] }, timezone: stringSchema(80) }, ['uiLocale']) } }, async (request) => ({ data: await repository.preferences(principalOf(request, secret), request.body) }));
  return app;
}
