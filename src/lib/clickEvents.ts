// Maps a clicked link to one fixed Vercel Analytics event name.
// Pure code: no DOM globals and no $lib imports, so node:test can load it.
// Event data never holds names, emails, phone numbers, free text or query strings.

export type ClickEventName = 'book_table' | 'call' | 'directions' | 'shop';
export type ClickPlace = 'header' | 'page' | 'footer';

const SITE_HOSTS = new Set(['levelonegamepub.com', 'www.levelonegamepub.com']);
const RESERVATION_PATHS = new Set(['/reservations', '/large-reso']);
const SHOP_HOST = 'shop.levelonegamepub.com';

function cleanPath(pathname: string): string {
	const path = pathname.toLowerCase().replace(/\/+$/, '');
	return path === '' ? '/' : path;
}

function isGoogleHost(host: string): boolean {
	// google.com, google.ca, google.co.uk and the same with www.
	return /^(www\.)?google\.[a-z.]+$/.test(host);
}

function isDirections(host: string, path: string): boolean {
	if (host === 'maps.app.goo.gl' || host === 'maps.apple.com') return true;
	if (/^maps\.google\.[a-z.]+$/.test(host)) return true;
	if (isGoogleHost(host) && (path === '/maps' || path.startsWith('/maps/'))) return true;
	if (host === 'goo.gl' && (path === '/maps' || path.startsWith('/maps/'))) return true;
	if (host === 'waze.com' || host === 'www.waze.com') return true;
	return false;
}

function isBooking(host: string, path: string, siteHost: string): boolean {
	if ((SITE_HOSTS.has(host) || host === siteHost) && RESERVATION_PATHS.has(path)) return true;
	if (host === 'tables.toasttab.com') return true;
	if ((host === 'tbdine.com' || host === 'www.tbdine.com') && path.startsWith('/book')) return true;
	return false;
}

/**
 * Returns the event name for a link target, or null when the link is not tracked.
 * `base` is the current page URL; it resolves relative links such as "/reservations".
 */
export function clickEventForHref(
	href: string | null | undefined,
	base: string
): ClickEventName | null {
	if (!href) return null;
	const raw = href.trim();
	if (raw === '' || raw.startsWith('#')) return null;
	if (/^tel:/i.test(raw)) return 'call';
	if (/^geo:/i.test(raw)) return 'directions';

	let url: URL;
	let baseUrl: URL;
	try {
		baseUrl = new URL(base);
		url = new URL(raw, baseUrl);
	} catch {
		return null;
	}
	if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;

	const host = url.hostname.toLowerCase();
	const path = cleanPath(url.pathname);

	if (host === SHOP_HOST) return 'shop';
	if (isBooking(host, path, baseUrl.hostname.toLowerCase())) return 'book_table';
	if (isDirections(host, path)) return 'directions';
	return null;
}

/** Fixed label for the part of the layout that holds the link. */
export function placeFor(inFooter: boolean, inMain: boolean): ClickPlace {
	if (inFooter) return 'footer';
	if (inMain) return 'page';
	return 'header';
}
