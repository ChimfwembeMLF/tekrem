/** Account lifecycle (data-model.md §1). Only `active` users can sign in. */
export enum UserStatus {
  UNCLAIMED = 'unclaimed',
  PENDING_VERIFICATION = 'pending_verification',
  ACTIVE = 'active',
  DISABLED = 'disabled',
}
