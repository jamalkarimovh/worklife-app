import { isSafeImageUrl } from '../../core/security.ts';

/**
 * Returns true only when avatarUrl is a real uploaded photo (never a local generated SVG data URI),
 * so Desktop Blueprint Slate views keep a clean matte dark-slate initials badge when no photo is uploaded.
 */
export function isRealUploadedAvatar(avatarUrl?: string): boolean {
  if (!avatarUrl || !isSafeImageUrl(avatarUrl)) return false;
  return !avatarUrl.trim().toLowerCase().startsWith('data:image/svg+xml');
}

export function getDesktopInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || 'WL'
  );
}
