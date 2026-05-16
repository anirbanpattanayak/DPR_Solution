import { Module } from '@nestjs/common';

import { DprController } from './dpr.controller';
import { DprService } from './dpr.service';
import { AccessControlModule } from '../access-control/access-control.module';

@Module({
  imports: [AccessControlModule],
  controllers: [DprController],
  providers: [DprService],
})
export class DprModule {}
