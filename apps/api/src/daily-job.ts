/**
 * Runs `run` a minute after start and then once a day (the retention jobs).
 * Started in `index.ts` only (never in tests). A failed run is logged as
 * `<label> failed` and passed to `onError`; the next run retries. Returns a
 * function stopping the job.
 */
export function startDailyJob(options: {
  label: string;
  run: () => Promise<void>;
  intervalMs?: number;
  log?: (message: string, error?: unknown) => void;
  /** Called with the error of a failed run (error reporting, #64). */
  onError?: (error: unknown) => void;
}): () => void {
  const { label, intervalMs = 24 * 60 * 60 * 1000, log = console.log, onError } = options;
  const run = async () => {
    try {
      await options.run();
    } catch (error) {
      log(`${label} failed`, error);
      onError?.(error);
    }
  };
  const first = setTimeout(() => void run(), 60_000);
  first.unref();
  const timer = setInterval(() => void run(), intervalMs);
  timer.unref();
  return () => {
    clearTimeout(first);
    clearInterval(timer);
  };
}
