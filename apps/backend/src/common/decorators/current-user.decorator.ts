import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface JwtUserClaims {
  sub: string;
  email: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtUserClaims => {
    const request = context.switchToHttp().getRequest<{ user?: JwtUserClaims }>();
    return request.user as JwtUserClaims;
  }
);
