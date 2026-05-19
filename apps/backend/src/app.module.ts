import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';

import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { ProfileModule } from './profile/profile.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AccessControlModule } from './access-control/access-control.module';
import { ScopeModule } from './scope/scope.module';
import { PolicyModule } from './policy/policy.module';
import { AuditModule } from './audit/audit.module';
import { DprModule } from './dpr/dpr.module';
import { RedisModule } from './redis/redis.module';
import { TenantModule } from './tenant/tenant.module';
import { AdminModule } from './admin/admin.module';
import { TenantGuard } from './tenant/tenant.guard';
import { validateEnv, type AppEnv } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      expandVariables: true,
      validate: validateEnv
    }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<AppEnv, true>) => ({
        throttlers: [
          {
            ttl: configService.getOrThrow('THROTTLE_TTL') * 1000,
            limit: configService.getOrThrow('THROTTLE_LIMIT')
          }
        ],
        storage: new ThrottlerStorageRedisService({
          host: configService.get('REDIS_HOST', 'localhost'),
          port: configService.get('REDIS_PORT', 6379),
          password: configService.get('REDIS_PASSWORD', undefined),
        }),
      })
    }),
    RedisModule,
    PrismaModule,
    UsersModule,
    AuthModule,
    ProfileModule,
    HealthModule,
    AccessControlModule,
    ScopeModule,
    PolicyModule,
    AuditModule,
    DprModule,
    TenantModule,
    AdminModule
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard
    },
    {
      provide: APP_GUARD,
      useClass: TenantGuard
    }
  ]
})
export class AppModule {}
