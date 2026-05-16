import { config } from 'dotenv';
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';

function findEnvFile(startDir: string): string | undefined {
  let dir = startDir;
  while (true) {
    const candidate = resolve(dir, '.env');
    if (existsSync(candidate)) return candidate;
    const parent = resolve(dir, '..');
    if (parent === dir) return undefined;
    dir = parent;
  }
}

const envPath = findEnvFile(process.cwd());
if (envPath) config({ path: envPath, override: true });

import 'reflect-metadata';

import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import helmet from 'helmet';

import { AppModule } from './app.module';
import { AppEnv } from './config/env.validation';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const configService = app.get(ConfigService<AppEnv, true>);
  const logger = new Logger('HTTP');
  const corsOriginSetting = configService.getOrThrow('CORS_ORIGIN');
  const corsOrigin =
    corsOriginSetting.trim() === '*'
      ? true
      : corsOriginSetting
          .split(',')
          .map((origin: string) => origin.trim())
          .filter(Boolean);

  app.use((req: any, res: any, next: any) => {
    const startedAt = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
      logger.log(
        `${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs.toFixed(1)}ms`
      );
    });

    next();
  });

  app.setGlobalPrefix(configService.getOrThrow('API_PREFIX'));
  app.use(helmet());
  app.enableCors({
    origin: corsOrigin,
    credentials: configService.getOrThrow('CORS_CREDENTIALS'),
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true
      }
    })
  );
  app.enableShutdownHooks();

  const port = configService.getOrThrow('PORT');
  await app.listen(port, '0.0.0.0');
  logger.log(`${configService.getOrThrow('APP_NAME')} listening on port ${port}`);
}

void bootstrap();
