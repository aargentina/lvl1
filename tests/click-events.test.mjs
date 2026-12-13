import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { clickEventForHref, placeFor } from '../src/lib/clickEvents.ts';

const BASE = 'https://www.levelonegamepub.com/food?table=4';
const event = (href, base = BASE) => clickEventForHref(href, base);

test('tel links are calls, also with spaces, dashes and capitals', () => {
	assert.equal(event('tel:+16139797529'), 'call');
	assert.equal(event('tel: +1 613 979 7529'), 'call');
	assert.equal(event('  TEL:613-979-7529'), 'call');
});

test('map and directions links', () => {
	for (const href of [
		'https://maps.google.com/?q=14+Waller+St+Ottawa+ON',
		'https://maps.google.ca/maps?q=Level+One',
		'https://www.google.com/maps/dir/?api=1&destination=14+Waller+St',
		'https://google.ca/maps/place/Level+One',
		'https://goo.gl/maps/abc123',
		'https://maps.app.goo.gl/AbCdEf',
		'https://maps.apple.com/?address=14+Waller+St',
		'https://waze.com/ul?q=14+Waller+St',
		'geo:45.427,-75.690'
	]) {
		assert.equal(event(href), 'directions', href);
	}
});

test('Google links that are not maps are not directions', () => {
	assert.equal(event('https://g.page/r/CYy97HsqQfS4EBM/review'), null);
	assert.equal(event('https://www.google.com/search?q=level+one'), null);
	assert.equal(event('https://goo.gl/abc123'), null);
	assert.equal(event('https://www.google.com/mapsfake'), null);
});

test('shop subdomain links are shop clicks', () => {
	assert.equal(event('https://shop.levelonegamepub.com/'), 'shop');
	assert.equal(event('https://SHOP.levelonegamepub.com/products/dice?ref=nav'), 'shop');
	assert.equal(event('//shop.levelonegamepub.com/collections/all'), 'shop');
	assert.equal(event('https://checkout.levelonegamepub.com/products/d-d-one-shot'), null);
	assert.equal(event('https://shop.levelonegamepub.com.example.com/'), null);
});

test('reservation pages and the booking provider are book_table', () => {
	for (const href of [
		'/reservations',
		'/reservations/',
		'/RESERVATIONS?party=2',
		'/large-reso',
		'https://levelonegamepub.com/reservations/',
		'https://www.levelonegamepub.com/reservations',
		'https://tables.toasttab.com/restaurants/9e200214-9e2a-40e1-82ab-fecc1ef61910/reserve?partySize=2',
		'https://www.tbdine.com/book/restaurant/level-one?idApp=70349'
	]) {
		assert.equal(event(href), 'book_table', href);
	}
	// A preview or local host counts its own reservation path.
	assert.equal(event('/reservations', 'http://localhost:5173/'), 'book_table');
	assert.equal(event('https://example.com/reservations'), null);
	assert.equal(event('/reservations-policy'), null);
});

test('unrelated and empty links are not tracked', () => {
	for (const href of [
		null,
		undefined,
		'',
		'#privacy',
		'/food',
		'/legal#privacy',
		'mailto:reservations@levelonegamepub.com',
		'https://www.instagram.com/levelonegamepub/',
		'https://boardgamegeek.com/',
		'javascript:void(0)',
		'http://[bad'
	]) {
		assert.equal(event(href), null, String(href));
	}
	assert.equal(event('/reservations', 'not a url'), null);
});

test('place labels are fixed', () => {
	assert.equal(placeFor(true, false), 'footer');
	assert.equal(placeFor(false, true), 'page');
	assert.equal(placeFor(false, false), 'header');
});

test('the layout uses one capture listener that never blocks the click', () => {
	const layout = readFileSync(new URL('../src/routes/+layout.svelte', import.meta.url), 'utf8');
	assert.equal(layout.match(/addEventListener\('click'/g)?.length, 1);
	assert.match(layout, /addEventListener\('click', onClick, \{ capture: true \}\)/);
	assert.match(layout, /removeEventListener\('click', onClick, \{ capture: true \}\)/);
	assert.doesNotMatch(layout, /preventDefault|stopPropagation|await /);
	assert.match(
		layout,
		/track\(name, \{\s*place: placeFor\(.*\),\s*path: window\.location\.pathname\s*\}\)/
	);
});
