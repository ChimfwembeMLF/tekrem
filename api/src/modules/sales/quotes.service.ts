import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, type EntityManager } from 'typeorm';

import type { AccessContext } from '../../common/access';
import { QuoteStatus } from '../../constants';
import {
  BaseCrudService,
  type ResourcePolicy,
  type WriteContext,
} from '../../common/crud';
import { QuoteEntity } from './entities/quote.entity';
import { QuoteItemEntity } from './entities/quote-item.entity';

/** quotes: staff see all; a portal customer sees their own clients' quotes (resources.md). */
export const QUOTE_POLICY: ResourcePolicy = {
  read: ['staff', 'portal'],
  create: ['staff'],
  update: ['staff'],
  remove: ['admin'],
  archive: ['staff'],
  portalColumn: 'clientId',
};

@Injectable()
export class QuotesService extends BaseCrudService<QuoteEntity> {
  constructor(dataSource: DataSource) {
    super(dataSource, {
      entity: QuoteEntity,
      policy: QUOTE_POLICY,
      searchColumns: ['quoteNumber', 'title'],
      documentNumber: { type: 'quote', field: 'quoteNumber' },
      includes: {
        client: {
          foreignKey: 'clientId',
          table: 'clients',
          labelColumn: 'name',
        },
      },
    });
  }

  // Editing the tax rate or discount on the quote itself must recompute its totals too.
  protected async afterUpdate(
    before: QuoteEntity,
    after: QuoteEntity,
    write: WriteContext,
  ): Promise<void> {
    if (before.taxRate !== after.taxRate || before.discount !== after.discount) {
      await this.recalculateTotals(write.manager, after.id);
    }
  }

  /** Portal detail: a customer's quotation with its line items (ownership enforced). */
  async portalDetail(
    access: AccessContext,
    id: string,
  ): Promise<{ quote: QuoteEntity; items: QuoteItemEntity[] }> {
    const quote = await this.dataSource
      .getRepository(QuoteEntity)
      .findOne({ where: { id } });
    if (
      !quote ||
      !quote.clientId ||
      !access.portalClientIds.includes(quote.clientId)
    ) {
      throw new NotFoundException('Quotation not found');
    }
    const items = await this.dataSource
      .getRepository(QuoteItemEntity)
      .find({ where: { quoteId: id }, order: { position: 'ASC' } });
    return { quote, items };
  }

  /**
   * A portal customer accepts or declines a quotation that belongs to one of their clients.
   * Only a `sent` quote can be responded to; ownership is enforced against portalClientIds.
   */
  async respondAsPortal(
    access: AccessContext,
    id: string,
    action: 'accept' | 'reject',
  ): Promise<QuoteEntity> {
    const repo = this.dataSource.getRepository(QuoteEntity);
    const quote = await repo.findOne({ where: { id } });
    if (
      !quote ||
      !quote.clientId ||
      !access.portalClientIds.includes(quote.clientId)
    ) {
      throw new NotFoundException('Quotation not found');
    }
    if (quote.status !== QuoteStatus.SENT) {
      throw new BadRequestException(
        'This quotation is not awaiting your response',
      );
    }
    const next =
      action === 'accept' ? QuoteStatus.ACCEPTED : QuoteStatus.REJECTED;
    await repo.update({ id }, { status: next });
    return (await repo.findOne({ where: { id } }))!;
  }

  /** Mirrors the invoice totals rollup: any line-item write recomputes the quote's money. */
  async recalculateTotals(
    manager: EntityManager,
    quoteId: string,
  ): Promise<void> {
    await manager.query(
      `UPDATE quotes q SET
         subtotal = x.sub,
         tax_amount = round((x.sub - q.discount) * q.tax_rate / 100.0, 2),
         total = round((x.sub - q.discount) + (x.sub - q.discount) * q.tax_rate / 100.0, 2)
       FROM (SELECT COALESCE(sum(line_total), 0) AS sub FROM quote_items WHERE quote_id = $1) x
       WHERE q.id = $1`,
      [quoteId],
    );
  }
}
