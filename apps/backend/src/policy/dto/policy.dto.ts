import { IsBoolean, IsEnum, IsInt, IsNotEmpty, IsObject, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

enum PolicyEffectEnum {
  ALLOW = 'ALLOW',
  DENY = 'DENY',
}

export class CreatePolicyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  module: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  action: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  condition: string;

  @IsOptional()
  @IsObject()
  conditionDsl?: Record<string, unknown>;

  @IsEnum(PolicyEffectEnum)
  effect: 'ALLOW' | 'DENY' = 'ALLOW';

  @IsInt()
  @Min(0)
  @Max(1000)
  priority: number = 0;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;
}

export class UpdatePolicyDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  condition?: string;

  @IsOptional()
  @IsObject()
  conditionDsl?: Record<string, unknown>;

  @IsOptional()
  @IsEnum(PolicyEffectEnum)
  effect?: 'ALLOW' | 'DENY';

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000)
  priority?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
