import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

export interface CreateTenantDto {
  name: string;
  slug: string;
}

export interface UpdateTenantDto {
  name?: string;
  isActive?: boolean;
}

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTenantDto) {
    const existing = await this.prisma.prisma.tenant.findUnique({
      where: { slug: dto.slug },
    });
    if (existing) {
      throw new BadRequestException('Tenant slug already exists');
    }

    return this.prisma.prisma.tenant.create({
      data: { name: dto.name, slug: dto.slug },
    });
  }

  async findAll() {
    return this.prisma.prisma.tenant.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const tenant = await this.prisma.prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new NotFoundException('Tenant not found');
    return tenant;
  }

  async update(id: string, dto: UpdateTenantDto) {
    await this.findById(id);
    return this.prisma.prisma.tenant.update({
      where: { id },
      data: dto,
    });
  }
}
