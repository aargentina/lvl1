import { error } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit';

// Legacy WordPress URL patterns that should return 410 Gone
const gonePatterns = [
	/^\/board_game\//,
	/^\/video_game\//,
	/^\/events\//,
	/^\/author\//,
	/^\/wp-content\//,
	/^\/wp-admin/,
	/^\/wp-json\//,
	/^\/wp-includes\//,
	/^\/category\//,
	/^\/tag\//,
	/^\/page\//,
	/^\/blog\//
];

export const handle: Handle = async ({ event, resolve }) => {
	const path = event.url.pathname;

	// Check for legacy WordPress patterns that should be 410 Gone
	for (const pattern of gonePatterns) {
		if (pattern.test(path)) {
			error(410, 'This page has been permanently removed.');
		}
	}

	return resolve(event);
};
