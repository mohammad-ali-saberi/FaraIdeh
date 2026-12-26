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
