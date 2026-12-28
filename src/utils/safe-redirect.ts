/** The path when it stays on this site, otherwise null. For redirects read from the address bar. */
export function safeRelativePath(path: string | null | undefined): string | null {
  if (!path) return null;
  if (!path.startsWith("/")) return null;
  if (path.includes("\\")) return null;
  if (path.includes("\t") || path.includes("\n") || path.includes("\r")) return null;
  if (path.startsWith("//")) return null;
  return path;
}
