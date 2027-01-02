import { queryOptions } from '@tanstack/react-query';
import { parseResponse } from 'hono/client';
import { api } from '@/lib/api';
import { moderationKeys } from './moderation-query';

const fetchAiUsage = () => parseResponse(api.admin['ai-usage'].$get());
type AiUsage = Awaited<ReturnType<typeof fetchAiUsage>>;
export type UsageSums = AiUsage['last30Days'];

export type CheckSums = AiUsage['receiptChecks']['last30Days'];

export const aiUsageQuery = () => queryOptions({ queryKey: moderationKeys.aiUsage(), queryFn: fetchAiUsage });
