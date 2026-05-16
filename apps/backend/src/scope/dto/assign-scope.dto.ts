import { IsNumber, IsOptional, IsUUID, Min, Validate, ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'chainageOrder', async: false })
class ChainageOrderConstraint implements ValidatorConstraintInterface {
  validate(_: unknown, args: ValidationArguments) {
    const obj = args.object as AssignChainageDto;
    return obj.startChainage <= obj.endChainage;
  }
  defaultMessage() {
    return 'startChainage must be <= endChainage';
  }
}

export class AssignProjectDto {
  @IsUUID('4')
  userId: string;

  @IsUUID('4')
  projectId: string;
}

export class AssignSectionDto {
  @IsUUID('4')
  userId: string;

  @IsUUID('4')
  sectionId: string;

  @IsUUID('4')
  projectId: string;
}

export class AssignChainageDto {
  @IsUUID('4')
  userId: string;

  @IsNumber()
  @Min(0)
  startChainage: number;

  @IsNumber()
  @Min(0)
  @Validate(ChainageOrderConstraint)
  endChainage: number;

  @IsOptional()
  @IsUUID('4')
  projectId?: string;

  @IsOptional()
  @IsUUID('4')
  sectionId?: string;
}
