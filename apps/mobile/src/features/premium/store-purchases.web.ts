import type { StorePurchases } from './store-purchases-port';

const unavailable = () => Promise.reject(new Error('Nothing is sold on the web'));

/** The web sells nothing (ADR-0037), and the store SDK is never part of its bundle. */
export const storePurchases: StorePurchases = {
  available: false,
  offer: () => Promise.resolve(null),
  buy: unavailable,
  restore: unavailable,
};
