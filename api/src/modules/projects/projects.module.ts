import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { createCrudController } from '../../common/crud';
import { AiModule } from '../ai/ai.module';
import { GithubService } from './github.service';
import { GithubController } from './github.controller';
import { ProjectsPortalController } from './projects-portal.controller';
import { ProjectDocsAiController } from './project-docs-ai.controller';
import { CreateProjectDto, UpdateProjectDto } from './dtos/project.dto';
import {
  CreateProjectPhaseDto,
  UpdateProjectPhaseDto,
} from './dtos/project-phase.dto';
import {
  CreateProjectMilestoneDto,
  UpdateProjectMilestoneDto,
} from './dtos/project-milestone.dto';
import { CreateEpicDto, UpdateEpicDto } from './dtos/epic.dto';
import { CreateSprintDto, UpdateSprintDto } from './dtos/sprint.dto';
import { CreateReleaseDto, UpdateReleaseDto } from './dtos/release.dto';
import { CreateTaskDto, UpdateTaskDto } from './dtos/task.dto';
import {
  CreateBoardColumnDto,
  UpdateBoardColumnDto,
} from './dtos/board-column.dto';
import {
  CreateProjectMemberDto,
  UpdateProjectMemberDto,
} from './dtos/project-member.dto';
import { CreateTaskCommentDto } from './dtos/task-comment.dto';
import {
  CreateProjectDocumentDto,
  UpdateProjectDocumentDto,
} from './dtos/project-document.dto';
import { ProjectEntity } from './entities/project.entity';
import { ProjectPhaseEntity } from './entities/project-phase.entity';
import { ProjectMilestoneEntity } from './entities/project-milestone.entity';
import { EpicEntity } from './entities/epic.entity';
import { SprintEntity } from './entities/sprint.entity';
import { ReleaseEntity } from './entities/release.entity';
import { TaskEntity } from './entities/task.entity';
import { BoardColumnEntity } from './entities/board-column.entity';
import { ProjectMemberEntity } from './entities/project-member.entity';
import { TaskCommentEntity } from './entities/task-comment.entity';
import { ProjectDocumentEntity } from './entities/project-document.entity';
import { PROJECT_POLICY, ProjectsService } from './projects.service';
import {
  PROJECT_PHASE_POLICY,
  ProjectPhasesService,
} from './project-phases.service';
import {
  PROJECT_MILESTONE_POLICY,
  MilestonesService,
} from './milestones.service';
import { EPIC_POLICY, EpicsService } from './epics.service';
import { SPRINT_POLICY, SprintsService } from './sprints.service';
import { RELEASE_POLICY, ReleasesService } from './releases.service';
import { TASK_POLICY, TasksService } from './tasks.service';
import {
  BOARD_COLUMN_POLICY,
  BoardColumnsService,
} from './board-columns.service';
import {
  PROJECT_MEMBER_POLICY,
  ProjectMembersService,
} from './project-members.service';
import {
  TASK_COMMENT_POLICY,
  TaskCommentsService,
} from './task-comments.service';
import {
  PROJECT_DOCUMENT_POLICY,
  ProjectDocumentsService,
} from './project-documents.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProjectEntity,
      ProjectPhaseEntity,
      ProjectMilestoneEntity,
      EpicEntity,
      SprintEntity,
      ReleaseEntity,
      TaskEntity,
      BoardColumnEntity,
      ProjectMemberEntity,
      TaskCommentEntity,
      ProjectDocumentEntity,
    ]),
    AiModule,
  ],
  controllers: [
    createCrudController({
      path: 'projects',
      policy: PROJECT_POLICY,
      service: ProjectsService,
      createDto: CreateProjectDto,
      updateDto: UpdateProjectDto,
    }),
    createCrudController({
      path: 'project-phases',
      policy: PROJECT_PHASE_POLICY,
      service: ProjectPhasesService,
      createDto: CreateProjectPhaseDto,
      updateDto: UpdateProjectPhaseDto,
    }),
    createCrudController({
      path: 'project-milestones',
      policy: PROJECT_MILESTONE_POLICY,
      service: MilestonesService,
      createDto: CreateProjectMilestoneDto,
      updateDto: UpdateProjectMilestoneDto,
    }),
    createCrudController({
      path: 'epics',
      policy: EPIC_POLICY,
      service: EpicsService,
      createDto: CreateEpicDto,
      updateDto: UpdateEpicDto,
    }),
    createCrudController({
      path: 'sprints',
      policy: SPRINT_POLICY,
      service: SprintsService,
      createDto: CreateSprintDto,
      updateDto: UpdateSprintDto,
    }),
    createCrudController({
      path: 'releases',
      policy: RELEASE_POLICY,
      service: ReleasesService,
      createDto: CreateReleaseDto,
      updateDto: UpdateReleaseDto,
    }),
    createCrudController({
      path: 'tasks',
      policy: TASK_POLICY,
      service: TasksService,
      createDto: CreateTaskDto,
      updateDto: UpdateTaskDto,
    }),
    createCrudController({
      path: 'board-columns',
      policy: BOARD_COLUMN_POLICY,
      service: BoardColumnsService,
      createDto: CreateBoardColumnDto,
      updateDto: UpdateBoardColumnDto,
    }),
    createCrudController({
      path: 'project-members',
      policy: PROJECT_MEMBER_POLICY,
      service: ProjectMembersService,
      createDto: CreateProjectMemberDto,
      updateDto: UpdateProjectMemberDto,
    }),
    createCrudController({
      path: 'task-comments',
      policy: TASK_COMMENT_POLICY,
      service: TaskCommentsService,
      createDto: CreateTaskCommentDto,
    }),
    createCrudController({
      path: 'project-documents',
      policy: PROJECT_DOCUMENT_POLICY,
      service: ProjectDocumentsService,
      createDto: CreateProjectDocumentDto,
      updateDto: UpdateProjectDocumentDto,
    }),
    ProjectDocsAiController,
    GithubController,
    ProjectsPortalController,
  ],
  providers: [
    ProjectsService,
    ProjectPhasesService,
    MilestonesService,
    EpicsService,
    SprintsService,
    ReleasesService,
    TasksService,
    BoardColumnsService,
    ProjectMembersService,
    TaskCommentsService,
    ProjectDocumentsService,
    GithubService,
  ],
  exports: [
    ProjectsService,
    ProjectPhasesService,
    MilestonesService,
    EpicsService,
    SprintsService,
    ReleasesService,
    TasksService,
    TaskCommentsService,
    ProjectDocumentsService,
  ],
})
export class ProjectsModule {}
