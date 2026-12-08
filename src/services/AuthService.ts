import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { AppError } from '../errors/AppError';
import { PublicUser, Role, User } from '../models/types';
import { UserRepository } from '../repositories/interfaces';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export interface AuthOptions {
  jwtSecret: string;
  jwtExpiresIn: string;
  saltRounds?: number;
}

export const toPublicUser = ({ passwordHash: _omit, ...rest }: User): PublicUser => rest;

export class AuthService {
  constructor(private readonly users: UserRepository, private readonly opts: AuthOptions) {}

  async register(input: { username: string; email: string; password: string }) {
    if (await this.users.findByEmail(input.email)) throw AppError.conflict('Email is already registered');
    if (await this.users.findByUsername(input.username)) throw AppError.conflict('Username is already taken');
    const passwordHash = await bcrypt.hash(input.password, this.opts.saltRounds ?? 10);
    // Every new account is a regular user. Admins are promoted directly in the database.
    const user = await this.users.create({ username: input.username, email: input.email, passwordHash, role: 'user' });
    return { user: toPublicUser(user), token: this.sign(user) };
  }

  async login(input: { email: string; password: string }) {
    const user = await this.users.findByEmail(input.email);
    // Same error for unknown email and wrong password, so attackers cannot probe which emails exist.
    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw AppError.unauthorized('Invalid email or password');
    }
    return { user: toPublicUser(user), token: this.sign(user) };
  }

  async getProfile(userId: string) {
    const user = await this.users.findById(userId);
    if (!user) throw AppError.notFound('User not found');
    return toPublicUser(user);
  }

  verifyToken(token: string): TokenPayload {
    try {
      const payload = jwt.verify(token, this.opts.jwtSecret) as jwt.JwtPayload;
      return { sub: String(payload.sub), role: payload.role as Role };
    } catch {
      throw AppError.unauthorized('Invalid or expired token');
    }
  }

  private sign(user: User) {
    return jwt.sign({ role: user.role }, this.opts.jwtSecret, {
      subject: user.id,
      expiresIn: this.opts.jwtExpiresIn as SignOptions['expiresIn'],
    });
  }
}
