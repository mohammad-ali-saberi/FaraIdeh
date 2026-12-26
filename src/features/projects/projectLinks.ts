export function projectWebsite(value?: string | null): string | undefined {
  const raw = value?.trim();
  if (!raw || /[\s\\]/.test(raw)) return undefined;
  if (!/^https?:\/\//i.test(raw) && !/^[\w-]+(?:\.[\w-]+)+(?:[:/?#]|$)/i.test(raw)) {
    return undefined;
  }
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}

export type ProjectLink = { kind: 'website' | 'github' | 'figma'; href: string };

/** Existing projectLink values can already be a website, repository or design. */
export function classifyProjectLink(value?: string | null): ProjectLink | undefined {
  const href = projectWebsite(value);
  if (!href) return undefined;
  const host = new URL(href).hostname.toLowerCase();
  const kind =
    host === 'github.com' || host === 'www.github.com'
      ? 'github'
      : host === 'figma.com' || host === 'www.figma.com'
        ? 'figma'
        : 'website';
  return { kind, href };
}
