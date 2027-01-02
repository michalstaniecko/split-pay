import { apiUrl } from './api-url';

const STAGING_API_ORIGIN = 'https://api-stage.splitpay.on.ihumbak.website';

/** Whether `url` is the staging API, whose groups and accounts are separate from production. */
export const isStagingApi = (url: string): boolean => url.replace(/\/+$/, '') === STAGING_API_ORIGIN;

export const usesStagingApi = isStagingApi(apiUrl);
