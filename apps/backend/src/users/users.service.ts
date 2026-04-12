import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import type { SafeUser, UserWithPasswordHash } from '../common/interfaces/safe-user.interface';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string): Promise<SafeUser | null> {
    const normalizedEmail = email.trim().toLowerCase();

    return (await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    })) as SafeUser | null;
  }

  async findAuthUserByEmail(email: string): Promise<UserWithPasswordHash | null> {
    const normalizedEmail = email.trim().toLowerCase();

    return (await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: true
      }
    })) as UserWithPasswordHash | null;
  }

  async findById(id: string): Promise<SafeUser> {
    const user = (await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    })) as SafeUser | null;

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async createUser(input: {
    email: string;
    name: string | null;
    passwordHash: string;
  }): Promise<SafeUser> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.findByEmail(normalizedEmail);

    if (existing) {
      throw new ConflictException('Email is already in use');
    }

    return this.prisma.user.create({
      data: {
        email: normalizedEmail,
        name: input.name,
        passwordHash: input.passwordHash
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        updatedAt: true
      }
    });
  }
}
