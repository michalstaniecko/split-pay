import { mergeConfig } from 'vitest/config';
import testConfig from './vitest.config';

/** Used by scripts/record-contract.sh only: `include` is replaced, not merged. */
const recordConfig = mergeConfig(testConfig, {});
recordConfig.test!.include = ['test/contract/record.ts'];
export default recordConfig;
