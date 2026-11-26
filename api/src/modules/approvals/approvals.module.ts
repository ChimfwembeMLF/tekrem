import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { CreateApprovalDto, UpdateApprovalDto } from './dtos/approval.dto';
import { ApprovalEntity } from './entities/approval.entity';
import { APPROVAL_POLICY, ApprovalsService } from './approvals.service';

@Module({
  imports: [TypeOrmModule.forFeature([ApprovalEntity])],
  controllers: [
    createCrudController({
      path: 'approvals',
      policy: APPROVAL_POLICY,
      service: ApprovalsService,
      createDto: CreateApprovalDto,
      updateDto: UpdateApprovalDto,
    }),
  ],
  providers: [ApprovalsService],
  exports: [ApprovalsService],
})
export class ApprovalsModule {}
