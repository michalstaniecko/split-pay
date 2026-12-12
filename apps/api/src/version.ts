/**
 * The git commit this API was built from, or `null` when unknown. Read from `SOURCE_COMMIT`,
 * which Coolify sets in the running container on every deploy; the Sentry SDK takes its
 * release from the same variable. Anything that is not a hex SHA (unset, `unknown`, the
 * variable's own name) is `null`.
 */
export function deployedCommitFromEnv(env: Record<string, string | undefined>): string | null {
  const value = env.SOURCE_COMMIT?.trim().toLowerCase();
  return value && /^[0-9a-f]{7,40}$/.test(value) ? value : null;
}
