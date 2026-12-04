import { Column, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** A per-document-type counter for sequential reference numbers (e.g. INV-2026-0042). */
@Entity({ name: 'document_sequences' })
export class DocumentSequenceEntity {
  /** e.g. 'quote', 'invoice', 'purchase_order', 'production_job', 'ticket', 'project'. */
  @PrimaryColumn({ type: 'text' })
  type: string;

  @Column({ type: 'text' })
  prefix: string;

  @Column({ type: 'integer', default: 4 })
  padding: number;

  @Column({ type: 'integer', default: 1 })
  nextNumber: number;

  /** When true the counter restarts at 1 each calendar year and the year is embedded. */
  @Column({ type: 'boolean', default: true })
  resetYearly: boolean;

  @Column({ type: 'integer' })
  year: number;

  @Column({ type: 'uuid', nullable: true })
  updatedBy: string | null;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
