import { JobStatus, MachineStatus, PriorityLevel } from '../../constants';
import { MachineEntity } from '../../modules/production/entities/machine.entity';
import { WorkstationEntity } from '../../modules/production/entities/workstation.entity';
import { ProductionJobEntity } from '../../modules/production/entities/production-job.entity';
import { PrintRunEntity } from '../../modules/production/entities/print-run.entity';
import { MaintenanceScheduleEntity } from '../../modules/production/entities/maintenance-schedule.entity';

import {
  type SeedContext,
  allClients,
  allProjects,
  at,
  dateOnly,
  isEmpty,
  money,
  resolveUsers,
} from './helpers';

/** Seed the print-production floor: machines, workstations, jobs, print runs and maintenance. */
export async function seedProduction(ctx: SeedContext): Promise<void> {
  if (!(await isEmpty(ctx.ds, MachineEntity))) {
    ctx.log('Production already present — skipped');
    return;
  }

  const { adminId, byEmail } = await resolveUsers(ctx.ds);
  const operatorId = byEmail.get('operator@tekrem.test') ?? adminId;
  const clients = await allClients(ctx.ds);
  const projects = await allProjects(ctx.ds);
  const projectByCode = (code: string): string | null =>
    projects.find((p) => p.code === code)?.id ?? null;

  const machines = ctx.ds.getRepository(MachineEntity);
  const [heidelberg, roland, guillotine] = await machines.save(
    machines.create([
      {
        name: 'Heidelberg Speedmaster',
        model: 'SX 52',
        machineType: 'Offset press',
        status: MachineStatus.RUNNING,
        location: 'Press Hall',
        capacityPerHour: money(12000),
        lastServiceDate: dateOnly(-40),
        nextServiceDate: dateOnly(20),
      },
      {
        name: 'Roland large-format',
        model: 'VersaUV LEC2',
        machineType: 'Wide-format printer',
        status: MachineStatus.IDLE,
        location: 'Press Hall',
        capacityPerHour: money(30),
        lastServiceDate: dateOnly(-15),
        nextServiceDate: dateOnly(45),
      },
      {
        name: 'Polar guillotine',
        model: 'N 92',
        machineType: 'Cutter',
        status: MachineStatus.MAINTENANCE,
        location: 'Finishing',
        capacityPerHour: money(400),
        lastServiceDate: dateOnly(-2),
        nextServiceDate: dateOnly(2),
        notes: 'Blade replacement in progress.',
      },
    ]),
  );

  const workstations = ctx.ds.getRepository(WorkstationEntity);
  const [prepress, press] = await workstations.save(
    workstations.create([
      { name: 'Prepress 1', stage: 'prepress', operatorId, active: true },
      {
        name: 'Press 1',
        stage: 'printing',
        machineId: heidelberg.id,
        operatorId,
        active: true,
      },
      {
        name: 'Finishing 1',
        stage: 'finishing',
        machineId: guillotine.id,
        operatorId,
        active: true,
      },
    ]),
  );

  const jobs = ctx.ds.getRepository(ProductionJobEntity);
  const [job1] = await jobs.save(
    jobs.create([
      {
        jobNumber: 'JOB-2026-0001',
        projectId: projectByCode('PRJ-003'),
        clientId: clients[2]?.id ?? null,
        title: 'Trade Kings packaging — first run',
        status: JobStatus.PRINTING,
        priority: PriorityLevel.HIGH,
        quantity: 5000,
        substrate: 'Coated 300gsm',
        finishing: 'Gloss lamination + die-cut',
        machineId: heidelberg.id,
        workstationId: press.id,
        operatorId,
        scheduledStart: at(-1),
        scheduledEnd: at(1),
        startedAt: at(-1),
        notes: 'Colour-critical — match brand swatch.',
        createdBy: adminId,
      },
      {
        jobNumber: 'JOB-2026-0002',
        clientId: clients[1]?.id ?? null,
        title: 'MTN pull-up banners',
        status: JobStatus.QUEUED,
        priority: PriorityLevel.MEDIUM,
        quantity: 20,
        substrate: 'Vinyl banner',
        finishing: 'Eyelets',
        machineId: roland.id,
        workstationId: prepress.id,
        scheduledStart: at(2),
        scheduledEnd: at(3),
        createdBy: adminId,
      },
    ]),
  );

  const printRuns = ctx.ds.getRepository(PrintRunEntity);
  await printRuns.save(
    printRuns.create([
      {
        productionJobId: job1.id,
        machineId: heidelberg.id,
        operatorId,
        sheetsPlanned: 5200,
        sheetsPrinted: 3100,
        wasteSheets: 80,
        startedAt: at(-1),
        notes: 'Run in progress.',
      },
    ]),
  );

  const maintenance = ctx.ds.getRepository(MaintenanceScheduleEntity);
  await maintenance.save(
    maintenance.create([
      {
        assetId: heidelberg.id,
        title: 'Heidelberg monthly service',
        frequency: 'monthly',
        nextDue: dateOnly(20),
        lastDone: dateOnly(-40),
        assigneeId: operatorId,
        active: true,
        createdBy: adminId,
      },
      {
        assetId: guillotine.id,
        title: 'Guillotine blade check',
        frequency: 'weekly',
        nextDue: dateOnly(2),
        lastDone: dateOnly(-2),
        assigneeId: operatorId,
        active: true,
        createdBy: adminId,
      },
    ]),
  );

  ctx.log(
    'Seeded machines, workstations, jobs, a print run and maintenance schedules',
  );
}
