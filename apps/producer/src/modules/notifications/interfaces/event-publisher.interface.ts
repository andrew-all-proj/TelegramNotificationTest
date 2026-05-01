import { DomainEvent } from '@app/common';

export const EVENT_PUBLISHER = Symbol('EVENT_PUBLISHER');

export interface EventPublisher {
  publish(event: DomainEvent): Promise<void>;
}
