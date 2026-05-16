import { IsNotEmpty, IsObject, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

class SimulateResourceDto {
  @IsOptional()
  @IsString()
  @MaxLength(36)
  id?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  projectId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  createdBy?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  sectionId?: string;
}

export class SimulateAccessDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(36)
  userId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(101)
  @Matches(/^[a-z_]+\.[a-z_]+$/, { message: 'permission must follow module.action format' })
  permission: string;

  @ValidateNested()
  @Type(() => SimulateResourceDto)
  @IsObject()
  resource: SimulateResourceDto;
}
