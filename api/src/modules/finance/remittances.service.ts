import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

/** Ports `finance_remit`: settle a due statutory remittance ledger entry. Admin only. */
@Injectable()
export class RemittancesService {
  constructor(private readonly dataSource: DataSource) {}

  async remit(entryId: string, reference: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const [entry] = await manager.query<{ status: string }[]>(
        `SELECT status FROM finance_ledger WHERE id = $1 FOR UPDATE`,
        [entryId],
      );
      if (!entry || entry.status !== 'due') {
        throw new ConflictException('This remittance is not due');
      }
      await manager.query(
        `UPDATE finance_ledger
            SET status = 'posted', reference = $2, posted_at = now(), entry_date = current_date
          WHERE id = $1`,
        [entryId, reference],
      );
    });
  }
}
