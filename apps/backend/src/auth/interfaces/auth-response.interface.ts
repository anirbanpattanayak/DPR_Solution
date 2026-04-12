import type { SafeUser } from '../../common/interfaces/safe-user.interface';

export interface AuthResponse {
  accessToken: string;
  user: SafeUser;
}
