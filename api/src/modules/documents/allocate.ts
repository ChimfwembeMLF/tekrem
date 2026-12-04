import type { EntityManager } from 'typeorm';

import { DocumentSequenceEntity } from './entities/document-sequence.entity';

export function formatDocNumber(
  seq: Pick<DocumentSequenceEntity, 'prefix' | 'padding' | 'resetYearly'>,
  n: number,
  year: number,
): string {
  const num = String(n).padStart(seq.padding, '0');
  return seq.resetYearly ? `${seq.prefix}-${year}-${num}` : `${seq.prefix}-${num}`;
}

/**
 * Atomically allocates the next reference number for `type`, inside the caller's transaction
 * (a pessimistic row lock serialises concurrent creates). Falls back to a timestamp-based number
 * if the type has no configured sequence, so record creation never fails on a missing config.
 */
export async function allocateDocumentNumber(
  manager: EntityManager,
  type: string,
): Promise<string> {
  const repo = manager.getRepository(DocumentSequenceEntity);
  const seq = await repo.findOne({
    where: { type },
    lock: { mode: 'pessimistic_write' },
  });
  const year = new Date().getFullYear();
  if (!seq) {
    return `${type.slice(0, 3).toUpperCase()}-${year}-${Date.now().toString().slice(-6)}`;
  }
  let n = seq.nextNumber;
  if (seq.resetYearly && seq.year !== year) {
    n = 1;
  }
  seq.nextNumber = n + 1;
  seq.year = year;
  await repo.save(seq);
  return formatDocNumber(seq, n, year);
}
