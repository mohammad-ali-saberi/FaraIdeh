interface RateLimitResult {
  allowed: boolean;
  message?: string;
}

/**
 * Simple in-memory sliding-window rate limiter for form submissions
 * (e.g. the order form), to prevent spam/bot abuse from a single IP.
 *
 * This process-local limiter is not suitable for serverless/multi-instance
 * deployments.
 */

const MAX_SUBMISSIONS = 3;
const SUBMISSION_WINDOW_MS = 60 * 60 * 1000; // 1 hour

interface SubmissionRecord {
  timestamps: number[];
}

const submissions = new Map<string, SubmissionRecord>();

/** Checks whether a new form submission from the given identifier is currently allowed. */
export function checkSubmissionRateLimit(identifier: string): RateLimitResult {
  const record = submissions.get(identifier);
  const now = Date.now();

  if (!record) {
    return { allowed: true };
  }

  // Keep only timestamps within the current window
  const recentTimestamps = record.timestamps.filter((t) => now - t < SUBMISSION_WINDOW_MS);

  if (recentTimestamps.length >= MAX_SUBMISSIONS) {
    return {
      allowed: false,
      message: 'تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید',
    };
  }

  return { allowed: true };
}

/** Records a new form submission timestamp for the given identifier. */
export function recordSubmission(identifier: string): void {
  const record = submissions.get(identifier) ?? { timestamps: [] };
  const now = Date.now();

  // Keep only timestamps within the current window before adding the new one
  const recentTimestamps = record.timestamps.filter((t) => now - t < SUBMISSION_WINDOW_MS);
  recentTimestamps.push(now);

  submissions.set(identifier, { timestamps: recentTimestamps });
}
