export const IDEMPOTENCY_STORE = Symbol('IDEMPOTENCY_STORE');

export type ProcessingReservation =
  | { status: 'reserved' }
  | { status: 'already_processed' }
  | { status: 'already_processing' };

export interface IdempotencyStore {
  reserve(eventId: string): Promise<ProcessingReservation>;
  markProcessed(eventId: string): Promise<void>;
  release(eventId: string): Promise<void>;
}
