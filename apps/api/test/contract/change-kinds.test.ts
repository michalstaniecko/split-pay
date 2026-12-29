import type { ChangeKind } from '@split-pay/shared';
import { expectTypeOf, it } from 'vitest';

type KindsReadBy100 =
  | 'group.create'
  | 'group.archive'
  | 'group.unarchive'
  | 'entry.create'
  | 'entry.edit'
  | 'entry.delete'
  | 'entry.restore'
  | 'member.add'
  | 'member.join'
  | 'member.leave'
  | 'member.remove'
  | 'member.rename'
  | 'member.attendance'
  | 'settings.update'
  | 'claim'
  | 'claim.undo';

/**
 * Checked by `pnpm typecheck`. A kind that 1.0.0 does not know breaks its
 * Activity and history screens (#247). Before adding one, raise `minSupported`
 * above 1.0.0 or leave such changes out of the answers to 1.0.0 (ADR-0033).
 */
it('has no change kind that breaks app 1.0.0', () => {
  expectTypeOf<Exclude<ChangeKind, KindsReadBy100>>().toBeNever();
});
