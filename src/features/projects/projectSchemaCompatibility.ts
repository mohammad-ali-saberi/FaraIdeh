import { projectDetailsSelect } from './projectDetails';

const newColumns = new Set(['slug', ...Object.keys(projectDetailsSelect)]);

// Only the known additive Project migration is eligible for fallback.
// Authentication errors, connectivity failures and unrelated schema errors must propagate.
export function isMissingProjectSchema(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('code' in error)) return false;
  const meta = 'meta' in error ? error.meta : undefined;
  const message = 'message' in error && typeof error.message === 'string' ? error.message : '';
  const value = (key: string) =>
    meta && typeof meta === 'object' && key in meta
      ? String((meta as Record<string, unknown>)[key])
      : '';
  const unquote = (name: string) => name.replace(/["`]/g, '');
  if (error.code === 'P2022') {
    const column = unquote(
      value('column') || message.match(/The column `([^`]+)` does not exist/)?.[1] || '',
    );
    const parts = column.split('.');
    return (
      (parts.length >= 2 && parts.at(-2) === 'Project' && newColumns.has(parts.at(-1)!)) ||
      (value('modelName') === 'Project' && newColumns.has(column))
    );
  }
  if (error.code === 'P2021') {
    const table = unquote(
      value('table') || message.match(/The table `([^`]+)` does not exist/)?.[1] || '',
    );
    return table.split('.').at(-1) === 'ProjectSlug';
  }
  return false;
}

export async function withProjectSchemaFallback<T>(
  read: () => Promise<T>,
  legacyRead: () => Promise<T>,
): Promise<T> {
  try {
    return await read();
  } catch (error) {
    if (!isMissingProjectSchema(error)) throw error;
    console.warn('[projects] Showcase migration is pending; using legacy read-only project data.');
    return legacyRead();
  }
}
