import { formatJobPrice, type JobListing } from '../../services/worklifeStore.ts';
import { copyTextToClipboard } from './clipboard.ts';

export function buildShortJobDeepLink(job: Pick<JobListing, 'id' | 'jobNumber'>): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://worklife.az';
  return `${origin}/?j=${job.jobNumber}`;
}

export function parseSharedJobNumberFromSearch(search: string): number | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const raw = params.get('j');
  if (!raw) return null;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

export async function shareJobDeepLink(
  job: JobListing
): Promise<{ shared: boolean; url: string; method: 'native' | 'clipboard' }> {
  const url = buildShortJobDeepLink(job);
  const text = `WorkLife #${job.jobNumber} · ${job.title} (${formatJobPrice(job)}) — ${url}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: `WorkLife Elan #${job.jobNumber}`,
        text,
        url,
      });
      return { shared: true, url, method: 'native' };
    } catch {
      // Fallback to clipboard copy if system share is dismissed or unavailable
    }
  }

  const copied = await copyTextToClipboard(url);
  return { shared: copied, url, method: 'clipboard' };
}
