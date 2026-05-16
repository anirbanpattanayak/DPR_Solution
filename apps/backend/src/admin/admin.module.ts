import { Module } from '@nestjs/common';

import { PolicyBuilderController } from './policy-builder.controller';
import { PolicyTemplateController } from './policy-template.controller';
import { PolicyPreviewController } from './policy-preview.controller';
import { DashboardController } from './dashboard.controller';
import { DslTreeConverter } from './dsl-tree.converter';
import { UiTreeValidator } from './ui-tree.validator';

@Module({
  controllers: [
    PolicyBuilderController,
    PolicyTemplateController,
    PolicyPreviewController,
    DashboardController,
  ],
  providers: [DslTreeConverter, UiTreeValidator],
  exports: [DslTreeConverter, UiTreeValidator],
})
export class AdminModule {}
