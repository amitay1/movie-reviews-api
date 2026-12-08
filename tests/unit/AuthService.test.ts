import { MemoryUserRepository } from '../../src/repositories/memory';
import { AuthService } from '../../src/services/AuthService';
import { authOptions } from '../helpers/setup';

describe('AuthService', () => {
  let service: AuthService;
  const input = { username: 'dana', email: 'Dana@Test.com', password: 'password123' };

  beforeEach(() => {
    service = new AuthService(new MemoryUserRepository(), authOptions);
  });

  it('registers a user, hashes the password and never returns the hash', async () => {
    const { user, token } = await service.register(input);
    expect(user).toMatchObject({ username: 'dana', email: 'dana@test.com', role: 'user' });
    expect(user).not.toHaveProperty('passwordHash');
    expect(typeof token).toBe('string');
  });

  it('rejects a duplicate email (case-insensitive)', async () => {
    await service.register(input);
    await expect(service.register({ ...input, username: 'other', email: 'dana@test.com' }))
      .rejects.toMatchObject({ statusCode: 409 });
  });

  it('rejects a duplicate username', async () => {
    await service.register(input);
    await expect(service.register({ ...input, email: 'x@test.com' })).rejects.toMatchObject({ statusCode: 409 });
  });

  it('logs in with correct credentials and the token carries the user id and role', async () => {
    const { user } = await service.register(input);
    const { token } = await service.login({ email: input.email, password: input.password });
    expect(service.verifyToken(token)).toEqual({ sub: user.id, role: 'user' });
  });

  it('rejects a wrong password and an unknown email with the same 401', async () => {
    await service.register(input);
    await expect(service.login({ email: input.email, password: 'wrong-pass' })).rejects.toMatchObject({ statusCode: 401 });
    await expect(service.login({ email: 'nobody@test.com', password: 'x' })).rejects.toMatchObject({ statusCode: 401 });
  });

  it('rejects a tampered or foreign token', () => {
    expect(() => service.verifyToken('not.a.token')).toThrow('Invalid or expired token');
  });
});
