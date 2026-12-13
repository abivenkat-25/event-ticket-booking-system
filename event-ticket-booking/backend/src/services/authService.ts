import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { conflict, isUniqueViolation, unauthorized } from '../errors';
import { AuthUser, PublicUser, Role, User } from '../domain/types';
import { UserRepository } from '../repositories/userRepository';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

const toPublic = ({ passwordHash: _omit, ...user }: User): PublicUser => user;

/** Registration, login and JWT handling. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly jwtSecret: string,
    private readonly bcryptRounds = 10,
    private readonly tokenLifetime = '8h',
  ) {}

  async register(input: { name: string; email: string; password: string }): Promise<AuthResult> {
    if (this.users.findByEmail(input.email)) throw conflict('An account with this email already exists');

    const passwordHash = await bcrypt.hash(input.password, this.bcryptRounds);
    try {
      const user = this.users.create({ name: input.name, email: input.email, passwordHash, role: 'user' });
      return this.issue(user);
    } catch (error) {
      if (isUniqueViolation(error)) throw conflict('An account with this email already exists');
      throw error;
    }
  }

  async login(input: { email: string; password: string }): Promise<AuthResult> {
    const user = this.users.findByEmail(input.email);
    const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !valid) throw unauthorized('Invalid email or password');
    return this.issue(user);
  }

  /** Creates an account with an explicit role. Used by the seed script and tests, not exposed via the API. */
  async createUserWithRole(input: { name: string; email: string; password: string; role: Role }): Promise<PublicUser> {
    const passwordHash = await bcrypt.hash(input.password, this.bcryptRounds);
    return toPublic(this.users.create({ ...input, passwordHash }));
  }

  verifyToken(token: string): AuthUser {
    try {
      const payload = jwt.verify(token, this.jwtSecret) as unknown as { sub: string; role: Role };
      return { id: Number(payload.sub), role: payload.role };
    } catch {
      throw unauthorized('Invalid or expired token');
    }
  }

  private issue(user: User): AuthResult {
    const token = jwt.sign({ role: user.role }, this.jwtSecret, {
      subject: String(user.id),
      expiresIn: this.tokenLifetime as jwt.SignOptions['expiresIn'],
    });
    return { token, user: toPublic(user) };
  }
}
