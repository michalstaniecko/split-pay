import { deviceStorage } from '@/lib/device-storage';
import { createEntitlementsStore } from './entitlements-store';

/** The last known entitlements of the User signed in on this device (#137). */
export const entitlementsCache = createEntitlementsStore(deviceStorage);
