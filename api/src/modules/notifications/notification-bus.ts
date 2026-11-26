import { Injectable } from '@nestjs/common';
import { Subject, type Observable } from 'rxjs';

import type { NotificationEntity } from './entities/notification.entity';

/**
 * In-process stream of committed notifications, consumed by the SSE endpoint (research R8).
 * Single api instance only; scaling out requires Redis pub/sub behind this same interface.
 */
@Injectable()
export class NotificationBus {
  private readonly subject = new Subject<NotificationEntity>();

  get events$(): Observable<NotificationEntity> {
    return this.subject.asObservable();
  }

  publish(notification: NotificationEntity): void {
    this.subject.next(notification);
  }
}
