import {
  IssueType,
  PriorityLevel,
  ProjectHealth,
  ProjectStatus,
  ProjectType,
  ReleaseStatus,
  SprintStatus,
  TaskStatus,
} from '../../constants';
import { ProjectEntity } from '../../modules/projects/entities/project.entity';
import { BoardColumnEntity } from '../../modules/projects/entities/board-column.entity';
import { ProjectPhaseEntity } from '../../modules/projects/entities/project-phase.entity';
import { ProjectMilestoneEntity } from '../../modules/projects/entities/project-milestone.entity';
import { EpicEntity } from '../../modules/projects/entities/epic.entity';
import { SprintEntity } from '../../modules/projects/entities/sprint.entity';
import { ReleaseEntity } from '../../modules/projects/entities/release.entity';
import { TaskEntity } from '../../modules/projects/entities/task.entity';

import {
  type SeedContext,
  allClients,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Matches DEFAULT_BOARD_COLUMNS in projects.service — direct inserts bypass the afterCreate hook. */
const DEFAULT_COLUMNS = [
  {
    name: 'Todo',
    colKey: 'todo',
    position: 0,
    category: 'todo',
    color: '#a1a1aa',
  },
  {
    name: 'In progress',
    colKey: 'in_progress',
    position: 1,
    category: 'active',
    color: '#f59e0b',
  },
  {
    name: 'Review',
    colKey: 'review',
    position: 2,
    category: 'active',
    color: '#8b5cf6',
  },
  {
    name: 'Blocked',
    colKey: 'blocked',
    position: 3,
    category: 'active',
    color: '#ef4444',
  },
  {
    name: 'Done',
    colKey: 'done',
    position: 4,
    category: 'done',
    color: '#10b981',
  },
];

/** Seed projects plus their board columns, phases, milestones, epics, sprints, releases and tasks. */
export async function seedProjects(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, ProjectEntity))) {
    ctx.log(
      'Projects already present — skipped (board/agile data left intact)',
    );
    return;
  }

  const { adminId, salesId } = await resolveUsers(ctx.ds);
  const clients = await allClients(ctx.ds);
  const clientId = (i: number): string | null => clients[i]?.id ?? null;

  const projects = ctx.ds.getRepository(ProjectEntity);
  const saved = await projects.save(
    projects.create([
      {
        code: 'PRJ-001',
        name: 'Zanaco digital banking portal',
        clientId: clientId(0),
        description: 'Customer-facing web portal with payments and statements.',
        status: ProjectStatus.IN_PROGRESS,
        priority: PriorityLevel.HIGH,
        health: ProjectHealth.ON_TRACK,
        projectType: ProjectType.SOFTWARE,
        progress: 65,
        budget: money(450000),
        contractValue: money(520000),
        plannedHours: money(1200),
        startDate: dateOnly(-60),
        dueDate: dateOnly(30),
        repoUrl: 'https://github.com/tekrem/zanaco-portal',
        stagingUrl: 'https://staging.zanaco-portal.tekrem.dev',
        productionUrl: 'https://portal.zanaco.co.zm',
        managerId: adminId,
        createdBy: adminId,
      },
      {
        code: 'PRJ-002',
        name: 'MTN campaign microsite',
        clientId: clientId(1),
        description: 'Landing pages for the Q4 marketing campaign.',
        status: ProjectStatus.IN_PROGRESS,
        priority: PriorityLevel.MEDIUM,
        health: ProjectHealth.AT_RISK,
        projectType: ProjectType.BRANDING_CREATIVE,
        progress: 30,
        budget: money(120000),
        contractValue: money(140000),
        startDate: dateOnly(-20),
        dueDate: dateOnly(10),
        managerId: adminId,
        createdBy: adminId,
      },
      {
        code: 'PRJ-003',
        name: 'Trade Kings packaging artwork',
        clientId: clientId(2),
        description: 'Print-ready packaging design for a new product line.',
        status: ProjectStatus.PLANNING,
        priority: PriorityLevel.MEDIUM,
        health: ProjectHealth.ON_TRACK,
        projectType: ProjectType.PRINT_PRODUCTION,
        progress: 10,
        budget: money(75000),
        contractValue: money(90000),
        startDate: dateOnly(-5),
        dueDate: dateOnly(45),
        managerId: adminId,
        createdBy: adminId,
      },
    ]),
  );
  ctx.log(`Seeded ${saved.length} projects`);

  // Board columns for every seeded project.
  const columns = ctx.ds.getRepository(BoardColumnEntity);
  await columns.save(
    saved.flatMap((p) =>
      DEFAULT_COLUMNS.map((c) =>
        columns.create({ ...c, projectId: p.id, createdBy: adminId }),
      ),
    ),
  );
  ctx.log(`Seeded ${saved.length * DEFAULT_COLUMNS.length} board columns`);

  const [p1, p2, p3] = saved;

  // Phases (PRJ-001 has a full lifecycle).
  const phases = ctx.ds.getRepository(ProjectPhaseEntity);
  const savedPhases = await phases.save(
    phases.create([
      {
        projectId: p1.id,
        name: 'Discovery',
        position: 0,
        status: TaskStatus.DONE,
        startDate: dateOnly(-60),
        endDate: dateOnly(-45),
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        name: 'Design',
        position: 1,
        status: TaskStatus.DONE,
        startDate: dateOnly(-45),
        endDate: dateOnly(-25),
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        name: 'Build',
        position: 2,
        status: TaskStatus.IN_PROGRESS,
        startDate: dateOnly(-25),
        endDate: dateOnly(15),
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        name: 'Launch',
        position: 3,
        status: TaskStatus.TODO,
        startDate: dateOnly(15),
        endDate: dateOnly(30),
        createdBy: adminId,
      },
      {
        projectId: p2.id,
        name: 'Design',
        position: 0,
        status: TaskStatus.IN_PROGRESS,
        startDate: dateOnly(-20),
        endDate: dateOnly(0),
        createdBy: adminId,
      },
      {
        projectId: p2.id,
        name: 'Launch',
        position: 1,
        status: TaskStatus.TODO,
        startDate: dateOnly(0),
        endDate: dateOnly(10),
        createdBy: adminId,
      },
    ]),
  );
  const buildPhase = savedPhases.find(
    (ph) => ph.projectId === p1.id && ph.name === 'Build',
  )!;

  // Milestones.
  const milestones = ctx.ds.getRepository(ProjectMilestoneEntity);
  await milestones.save(
    milestones.create([
      {
        projectId: p1.id,
        phaseId: savedPhases[0].id,
        title: 'Requirements signed off',
        dueDate: dateOnly(-45),
        completed: true,
        completedAt: new Date(),
        billingAmount: money(90000),
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        phaseId: savedPhases[1].id,
        title: 'Design approved',
        dueDate: dateOnly(-25),
        completed: true,
        completedAt: new Date(),
        billingAmount: money(130000),
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        phaseId: buildPhase.id,
        title: 'Beta release',
        dueDate: dateOnly(12),
        completed: false,
        billingAmount: money(150000),
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Go live',
        dueDate: dateOnly(30),
        completed: false,
        billingAmount: money(150000),
        createdBy: adminId,
      },
      {
        projectId: p2.id,
        title: 'Campaign launch',
        dueDate: dateOnly(10),
        completed: false,
        createdBy: adminId,
      },
    ]),
  );

  // Epics.
  const epics = ctx.ds.getRepository(EpicEntity);
  const savedEpics = await epics.save(
    epics.create([
      {
        projectId: p1.id,
        title: 'Authentication & onboarding',
        description: 'Sign-in, KYC and account linking.',
        color: '#515AA6',
        status: TaskStatus.IN_PROGRESS,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Payments',
        description: 'Transfers, bill pay and statements.',
        color: '#0ea5e9',
        status: TaskStatus.TODO,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Reporting',
        description: 'Statements and analytics.',
        color: '#10b981',
        status: TaskStatus.BACKLOG,
        createdBy: adminId,
      },
    ]),
  );

  // Sprints.
  const sprints = ctx.ds.getRepository(SprintEntity);
  const savedSprints = await sprints.save(
    sprints.create([
      {
        projectId: p1.id,
        name: 'Sprint 3',
        goal: 'Ship payments MVP',
        startDate: dateOnly(-14),
        endDate: dateOnly(0),
        status: SprintStatus.COMPLETED,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        name: 'Sprint 4',
        goal: 'Statements & hardening',
        startDate: dateOnly(0),
        endDate: dateOnly(14),
        status: SprintStatus.ACTIVE,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        name: 'Sprint 5',
        goal: 'Launch readiness',
        startDate: dateOnly(14),
        endDate: dateOnly(28),
        status: SprintStatus.PLANNED,
        createdBy: adminId,
      },
    ]),
  );
  const activeSprint = savedSprints.find(
    (s) => s.status === SprintStatus.ACTIVE,
  )!;

  // Releases.
  const releases = ctx.ds.getRepository(ReleaseEntity);
  const savedReleases = await releases.save(
    releases.create([
      {
        projectId: p1.id,
        version: 'v0.9.0',
        name: 'Beta',
        notes: 'Internal beta with payments.',
        releaseDate: dateOnly(12),
        status: ReleaseStatus.IN_PROGRESS,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        version: 'v1.0.0',
        name: 'GA',
        notes: 'Public launch.',
        releaseDate: dateOnly(30),
        status: ReleaseStatus.PLANNED,
        createdBy: adminId,
      },
    ]),
  );
  const betaRelease = savedReleases[0];

  // Tasks — statuses use board column keys ('backlog' sits in the Backlog view).
  const tasks = ctx.ds.getRepository(TaskEntity);
  await tasks.save(
    tasks.create([
      {
        projectId: p1.id,
        title: 'Design login & dashboard',
        status: 'done',
        priority: PriorityLevel.HIGH,
        issueType: IssueType.STORY,
        assigneeId: salesId,
        estimatedHours: money(16),
        loggedHours: money(15),
        storyPoints: 5,
        position: 1,
        phaseId: savedPhases[1].id,
        epicId: savedEpics[0].id,
        sprintId: savedSprints[0].id,
        releaseId: betaRelease.id,
        labels: ['ui', 'auth'],
        createdBy: adminId,
        dueDate: dateOnly(-30),
      },
      {
        projectId: p1.id,
        title: 'Implement account linking (KYC)',
        status: 'in_progress',
        priority: PriorityLevel.HIGH,
        issueType: IssueType.STORY,
        assigneeId: adminId,
        estimatedHours: money(24),
        loggedHours: money(10),
        storyPoints: 8,
        position: 1,
        phaseId: buildPhase.id,
        epicId: savedEpics[0].id,
        sprintId: activeSprint.id,
        releaseId: betaRelease.id,
        labels: ['auth'],
        createdBy: adminId,
        dueDate: dateOnly(5),
      },
      {
        projectId: p1.id,
        title: 'Integrate payments API',
        status: 'in_progress',
        priority: PriorityLevel.URGENT,
        issueType: IssueType.STORY,
        assigneeId: adminId,
        estimatedHours: money(32),
        loggedHours: money(8),
        storyPoints: 13,
        position: 2,
        phaseId: buildPhase.id,
        epicId: savedEpics[1].id,
        sprintId: activeSprint.id,
        releaseId: betaRelease.id,
        labels: ['payments', 'api'],
        createdBy: adminId,
        dueDate: dateOnly(9),
      },
      {
        projectId: p1.id,
        title: 'Statements PDF export',
        status: 'review',
        priority: PriorityLevel.MEDIUM,
        issueType: IssueType.TASK,
        assigneeId: salesId,
        estimatedHours: money(12),
        loggedHours: money(11),
        storyPoints: 5,
        position: 1,
        epicId: savedEpics[2].id,
        sprintId: activeSprint.id,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Fix OTP timeout on slow networks',
        status: 'blocked',
        priority: PriorityLevel.HIGH,
        issueType: IssueType.BUG,
        assigneeId: adminId,
        estimatedHours: money(6),
        storyPoints: 3,
        position: 1,
        epicId: savedEpics[0].id,
        sprintId: activeSprint.id,
        labels: ['bug', 'auth'],
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Spike: push notifications provider',
        status: 'todo',
        priority: PriorityLevel.LOW,
        issueType: IssueType.SPIKE,
        estimatedHours: money(8),
        storyPoints: 2,
        position: 1,
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Analytics dashboard',
        status: 'backlog',
        priority: PriorityLevel.LOW,
        issueType: IssueType.STORY,
        storyPoints: 8,
        position: 1,
        epicId: savedEpics[2].id,
        labels: ['reporting'],
        createdBy: adminId,
      },
      {
        projectId: p1.id,
        title: 'Multi-currency support',
        status: 'backlog',
        priority: PriorityLevel.LOW,
        issueType: IssueType.STORY,
        storyPoints: 5,
        position: 2,
        epicId: savedEpics[1].id,
        createdBy: adminId,
      },
      {
        projectId: p2.id,
        title: 'Build campaign landing page',
        status: 'in_progress',
        priority: PriorityLevel.MEDIUM,
        issueType: IssueType.TASK,
        assigneeId: salesId,
        estimatedHours: money(12),
        loggedHours: money(4),
        storyPoints: 3,
        position: 1,
        phaseId: savedPhases[4].id,
        createdBy: adminId,
        dueDate: dateOnly(2),
      },
      {
        projectId: p2.id,
        title: 'Write campaign copy',
        status: 'todo',
        priority: PriorityLevel.MEDIUM,
        issueType: IssueType.TASK,
        estimatedHours: money(6),
        storyPoints: 2,
        position: 1,
        createdBy: adminId,
      },
      {
        projectId: p3.id,
        title: 'Prepare print proofs',
        status: 'todo',
        priority: PriorityLevel.MEDIUM,
        issueType: IssueType.TASK,
        assigneeId: adminId,
        estimatedHours: money(8),
        storyPoints: 2,
        position: 1,
        createdBy: adminId,
      },
    ]),
  );
  ctx.log('Seeded phases, milestones, epics, sprints, releases and tasks');
}
