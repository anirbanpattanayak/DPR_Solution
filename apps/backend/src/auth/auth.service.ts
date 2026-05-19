import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

import type { AppEnv } from '../config/env.validation';
import type { SafeUser, UserWithPasswordHash } from '../common/interfaces/safe-user.interface';
import { UsersService } from '../users/users.service';
import type { AuthResponse } from './interfaces/auth-response.interface';
import type { JwtPayload } from './interfaces/jwt-payload.interface';
import { validateSignupName } from './validators/validate-signup-name';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AppEnv, true>
  ) {}

  async signup(input: {
    email: string;
    password: string;
    name?: string;
  }): Promise<AuthResponse> {
    const email = input.email.toLowerCase().trim();
    const name = validateSignupName(input.name);
    const existingUser = await this.usersService.findByEmail(email);

    if (existingUser) {
      throw new ConflictException('Email is already in use');
    }

    const saltRounds = this.configService.getOrThrow('BCRYPT_SALT_ROUNDS');
    const passwordHash = await bcrypt.hash(input.password, saltRounds);

    const user = await this.usersService.createUser({
      email,
      name,
      passwordHash
    });

    return {
      accessToken: await this.issueAccessToken(user),
      user
    };
  }

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    const email = input.email.toLowerCase().trim();
    const user = await this.usersService.findAuthUserByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return {
      accessToken: await this.issueAccessToken(user),
      user: this.toSafeUser(user)
    };
  }

  async verifyProfileUser(userId: string): Promise<SafeUser> {
    return this.usersService.findById(userId);
  }

  private async issueAccessToken(
    user: Pick<SafeUser, 'id' | 'email'> & { role?: string; tenantId?: string | null }
  ): Promise<string> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role ?? 'USER',
      tenantId: user.tenantId ?? null
    };

    return this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow('JWT_SECRET'),
      expiresIn: this.configService.getOrThrow('JWT_EXPIRES_IN')
    });
  }

  private toSafeUser(user: SafeUser | UserWithPasswordHash): SafeUser {
    const { id, email, name, role, tenantId, createdAt, updatedAt } = user;
    return { id, email, name, role, tenantId, createdAt, updatedAt };
  }
}
