import { browser } from '$app/environment';
import {
	readMenuStock,
	isStockRoute,
	CLIENT_STOCK_TIMEOUT_MS,
	type WebsiteMenuStockItem
} from '$lib/menuStock';

// ponytail: one module-level store shared by every menu section on the page,
// so /food and /drink need no changes at all. Per-page state would only matter
// if two menus ever had to show different stock, which they don't.
// Because it outlives a client-side navigation, callers must decide whether the
// current page may render what's in here.
const stock = $state({
	byKey: {} as Record<string, WebsiteMenuStockItem>
});

export const menuStock = stock;

// Stock is read once when a menu page opens and once each time the page comes
// back on screen (phone unlocked, tab reselected). There is no timer: a timer
// made one open menu ask every 30 s, about 100K requests a month.
// Skip a read that starts within a minute of the last one: menu sections on
// one page all call this together, and a phone that flips between apps must
// not send a burst of reads.
const MIN_READ_GAP_MS = 60_000;

let listening = false;
let inFlight = false;
let lastLoadAt = -Infinity;

const onStockPage = () => isStockRoute(window.location.pathname);

async function load() {
	if (inFlight || Date.now() - lastLoadAt < MIN_READ_GAP_MS) return;
	inFlight = true;
	lastLoadAt = Date.now();
	try {
		const payload = await readMenuStock(fetch, '/api/menu-stock', CLIENT_STOCK_TIMEOUT_MS);
		stock.byKey = Object.fromEntries(payload.items.map((item) => [item.key, item]));
	} catch (error) {
		// Keep the last confirmed labels. A dead feed must never make an
		// unavailable item look available; a stale label is the safe direction.
		console.error('[menu-stock] refresh failed', error);
	} finally {
		inFlight = false;
	}
}

/** Safe to call from every section: reads stock once for each menu page open. */
export function startMenuStockPolling() {
	if (!browser || !onStockPage()) return;
	if (!listening) {
		listening = true;
		document.addEventListener('visibilitychange', () => {
			// After a client-side nav away from the menu, the page is not a menu
			// page any more, so coming back on screen reads nothing.
			if (document.visibilityState === 'visible' && onStockPage()) void load();
		});
	}
	void load();
}
