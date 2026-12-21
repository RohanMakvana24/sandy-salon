import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LOCATION_SECTION_COPY,
  SALON_LOCATION_CONFIG,
  FOOTER_NAV_LINKS,
  getVerifiedContactRows,
  isSalonOpen,
} from './contactConfig';

test('Phase 9 location copy matches exact specifications', () => {
  assert.equal(LOCATION_SECTION_COPY.sectionId, 'contact');
  assert.equal(LOCATION_SECTION_COPY.eyebrow, '09 / VISIT SANDY');
  assert.equal(LOCATION_SECTION_COPY.headlineLine1, 'YOUR NEXT');
  assert.equal(LOCATION_SECTION_COPY.headlineLine2, 'DESTINATION.');
  assert.equal(
    LOCATION_SECTION_COPY.supportingDescription,
    'Great style begins with a visit. Find your grooming experience in Rajkot.'
  );
  assert.equal(LOCATION_SECTION_COPY.directionsButtonText, 'GET DIRECTIONS');
  assert.equal(LOCATION_SECTION_COPY.oversizedBrandText, 'SANDY.');
  assert.equal(LOCATION_SECTION_COPY.footerBrandTagline, 'THE ART OF GROOMING.');
  assert.equal(LOCATION_SECTION_COPY.footerBrandSub, 'Precision. Style. Confidence.');
});

test('SALON_LOCATION_CONFIG contains verified Rajkot location and real business fields', () => {
  assert.equal(SALON_LOCATION_CONFIG.salonName, "Sandy Men's Salon");
  assert.equal(SALON_LOCATION_CONFIG.city, 'Rajkot');
  assert.equal(SALON_LOCATION_CONFIG.state, 'Gujarat');
  assert.equal(SALON_LOCATION_CONFIG.country, 'India');
  assert.ok(SALON_LOCATION_CONFIG.googleMapsDirectionsUrl.startsWith('https://www.google.com/maps'));
  assert.ok(SALON_LOCATION_CONFIG.googleMapsEmbedUrl.startsWith('https://maps.google.com/maps'));
  assert.ok(SALON_LOCATION_CONFIG.phone.length >= 10);
});

test('FOOTER_NAV_LINKS contains all real existing website section links in order', () => {
  const ids = FOOTER_NAV_LINKS.map((link) => link.id);
  assert.deepEqual(ids, [
    'home',
    'services',
    'about',
    'gallery',
    'testimonials',
    'booking',
    'contact',
  ]);

  for (const link of FOOTER_NAV_LINKS) {
    assert.ok(link.href.startsWith('#'));
    assert.ok(link.label.length > 0);
  }
});

test('getVerifiedContactRows filters and formats verified contact items with proper protocols', () => {
  const rows = getVerifiedContactRows(SALON_LOCATION_CONFIG);

  assert.equal(rows.length, 5);
  assert.equal(rows[0].id, 'visit');
  assert.equal(rows[0].label, 'VISIT US');
  assert.ok(rows[0].href?.startsWith('https://www.google.com/maps'));

  assert.equal(rows[1].id, 'call');
  assert.equal(rows[1].label, 'CALL US');
  assert.ok(rows[1].href?.startsWith('tel:+91'));

  assert.equal(rows[2].id, 'whatsapp');
  assert.equal(rows[2].label, 'WHATSAPP');
  assert.ok(rows[2].href?.startsWith('https://wa.me/91'));

  assert.equal(rows[3].id, 'follow');
  assert.equal(rows[3].label, 'FOLLOW US');
  assert.ok(rows[3].href?.startsWith('https://instagram.com/'));

  assert.equal(rows[4].id, 'hours');
  assert.equal(rows[4].label, 'OPENING HOURS');
  assert.equal(rows[4].value, 'Monday – Friday: 10:00 AM – 09:30 PM · Saturday – Sunday: 09:30 AM – 10:00 PM');
});

test('getVerifiedContactRows omits fields gracefully when values are empty', () => {
  const partialConfig = {
    ...SALON_LOCATION_CONFIG,
    instagramUrl: '',
    instagramHandle: '',
    whatsapp: '',
  };

  const rows = getVerifiedContactRows(partialConfig);
  assert.equal(rows.some((r) => r.id === 'follow'), false);
  assert.equal(rows.some((r) => r.id === 'whatsapp'), false);
  assert.equal(rows.length, 3);
});

test('salon status follows Rajkot opening and closing times on weekdays and weekends', () => {
  for (const [date, before, start, last, end] of [
    ['2026-12-18', '09:59', '10:00', '21:29', '21:30'],
    ['2026-12-19', '09:29', '09:30', '21:59', '22:00'],
    ['2026-12-20', '09:29', '09:30', '21:59', '22:00'],
  ]) {
    const open = (time: string) => isSalonOpen(new Date(`${date}T${time}:00+05:30`));
    assert.deepEqual([before, start, last, end].map(open), [false, true, true, false]);
  }
});
