// Run with `npm test`. Vite compiles the TypeScript, so no test runner is needed.
import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
after(() => vite.close());
const {
  photoUrl, parseLocation, findMapsLink, getDirectionsUrl, calculateAverageRating,
  latestByMember, describeFans, distanceKm, formatDistance, timeAgo, filterPlaces, suggestPlaces,
} =
  await vite.ssrLoadModule('/src/utils/helpers.ts');

const { GET } = await vite.ssrLoadModule('/api/maps-link.ts');

test('photoUrl resizes Cloudinary photos only', () => {
  assert.equal(
    photoUrl('https://res.cloudinary.com/demo/image/upload/v1/a.jpg', 640),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1/a.jpg'
  );
  assert.equal(photoUrl('https://example.com/a.jpg', 640), 'https://example.com/a.jpg');
});

test('directions go to the exact pin', () => {
  assert.equal(
    getDirectionsUrl(3.0738, 101.5183),
    'https://www.google.com/maps/dir/?api=1&destination=3.0738,101.5183'
  );
});

test('parseLocation reads coordinates and full links', () => {
  const expected = { latitude: 3.0738, longitude: 101.5183 };
  for (const input of [
    '3.0738, 101.5183',
    ' (3.0738,101.5183) ',
    'https://www.google.com/maps/place/X/@3.01,101.01,17z/data=!3m1!8m2!3d3.0738!4d101.5183',
    'https://www.google.com/maps/@3.0738,101.5183,17z',
    'https://www.google.com/maps/search/?api=1&query=3.0738%2C101.5183',
    'https://www.google.com/maps/search/3.0738,+101.5183?entry=tts',
  ]) {
    assert.deepEqual(parseLocation(input), expected, input);
  }
});

test('parseLocation rejects what it cannot place', () => {
  for (const input of ['', 'https://maps.app.goo.gl/abc123', 'Jalan 3.5, 101', '93.1, 101.5', '%']) {
    assert.equal(parseLocation(input), null, input);
  }
});

test('findMapsLink finds the link beside a shop name', () => {
  assert.equal(findMapsLink('Kedai Xhttps://maps.app.goo.gl/abc123?g_st=ac'), 'https://maps.app.goo.gl/abc123?g_st=ac');
  assert.equal(findMapsLink('https://example.com/maps'), null);
});

test('maps-link finds the exact pin and never guesses', async (t) => {
  const id = '0x31cc4966484efb9d:0xe1ea2a0fbf575298';
  const phone = `https://maps.google.com?q=Kedai&ftid=${id}&entry=gps`;
  const page = (pinId) => `x[["${pinId}","Kedai \\"X\\", KL",[3.143,101.6988],"1"]`;
  const run = async (redirect, embed = '', link = 'https://maps.app.goo.gl/abc123?g_st=ic') => {
    t.mock.method(globalThis, 'fetch', async (url) =>
      /\/maps\/embed|output=embed/.test(url)
        ? new Response(embed)
        : new Response(null, { status: 302, headers: { location: redirect } }));
    const response = await GET(new Request(`https://app.test/api/maps-link?${new URLSearchParams({ link })}`));
    return (await response.json()).location;
  };
  const desktop = 'https://www.google.com/maps/place/X/@3.01,101.01,17z/data=!1s0x1:0x2!8m2!3d3.0738!4d101.5183';

  assert.equal(await run(phone, page(id)), '3.143, 101.6988');
  assert.equal(await run('', page(id), phone), '3.143, 101.6988');
  assert.equal(await run(desktop), desktop);
  const searched = 'https://www.google.com/search?kgmid=/g/11b&q=Kedai';
  const share = 'https://share.google/abc123';
  const branches = '[["1","2"],"/g/11a",null,[10000000,1000000000]],[["3","4"],"/g/11b",null,[29653470,1017202760]]';
  assert.equal(await run(searched, branches, share), '2.9653470, 101.7202760');
  assert.equal(await run(searched, branches.replace('11b', '11c'), share), null);
  assert.equal(await run(phone, '["spotlit",null]'), null);
  assert.equal(await run('https://example.com/?q=3.1,101.5'), null);

  t.mock.method(console, 'error', () => {});
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  assert.equal((await GET(new Request('https://app.test/?link=https://maps.app.goo.gl/a'))).status, 502);
});

test('average ignores invalid ratings', () => {
  assert.deepEqual(calculateAverageRating([]), { average: null, count: 0 });
  assert.deepEqual(calculateAverageRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }, { rating: 9 }]), {
    average: 4.3,
    count: 3,
  });
});

const at = (iso) => ({ seconds: Date.parse(iso) / 1000 });
const review = (memberId, rating, day, extra = {}) => ({
  id: `${memberId}${day}`, restaurantId: 'x', memberId, memberName: memberId, rating, feedback: '', createdAt: at(day), ...extra,
});

test('only the latest visit of each person counts', () => {
  const latest = latestByMember([
    review('Ayah', 2, '2026-01-01'),
    review('Ayah', 5, '2026-03-01'),
    review('Ibu', 3, '2026-02-01'),
    // Written last, but about an older meal.
    review('Ibu', 1, '2026-04-01', { visitedAt: at('2026-01-15') }),
  ]);
  assert.deepEqual(latest.map((r) => [r.memberId, r.rating]), [['Ayah', 5], ['Ibu', 3]]);
});

test('fans are named from ratings of 4 or more', () => {
  const day = '2026-01-01';
  assert.equal(describeFans([]), '');
  assert.equal(describeFans([review('Ayah', 3, day)]), '');
  assert.equal(describeFans([review('Ayah', 5, day), review('Ibu', 2, day)]), 'Ayah paling suka');
  assert.equal(describeFans([review('Ayah', 5, day), review('Ibu', 4, day)]), 'Semua suka');
  const three = ['Ibu', 'Kakak', 'Adik'].map((name) => review(name, 5, day));
  assert.equal(describeFans([...three, review('Ayah', 3, day)]), 'Ibu, Kakak dan Adik paling suka');
});

test('distance and time read naturally', () => {
  const km = distanceKm({ latitude: 3.139, longitude: 101.6869 }, { latitude: 5.4141, longitude: 100.3288 });
  assert.ok(km > 290 && km < 298, String(km));
  assert.equal(formatDistance(0), '10 m');
  assert.equal(formatDistance(0.84), '840 m');
  assert.equal(formatDistance(1.44), '1.4 km');
  assert.equal(formatDistance(12.6), '13 km');
  const now = new Date(2026, 5, 20, 1).getTime();
  const ago = (days) => timeAgo(new Date(2026, 5, 20 - days, 23).getTime(), now);
  assert.deepEqual([ago(0), ago(1), ago(9), ago(21), ago(120)], ['hari ini', 'semalam', '9 hari lepas', '3 minggu lepas', '4 bulan lepas']);
});

const NOW = Date.parse('2026-06-20');
const place = (id, rating, daysAgo, latitude, extra = {}) => ({
  id, name: id, address: null, latitude, longitude: 101, averageRating: rating,
  reviewCount: rating ? 1 : 0, lastVisit: rating ? NOW - daysAgo * 864e5 : 0, fans: '', ...extra,
});
const PLACES = [
  place('jauh', 4.8, 100, 4),
  place('dekat', 3.5, 30, 3.001),
  place('semalam', 5, 1, 3),
  place('cuba', null, 0, 3.5, { status: 'want' }),
  place('lama', 4, 300, 3.8),
];
const HERE = { latitude: 3, longitude: 101 };
const ids = (list) => list.map((p) => p.id);

test('filters order the list and never change the original', () => {
  const before = ids(PLACES);
  assert.deepEqual(ids(filterPlaces(PLACES, 'near', '', HERE)), ['semalam', 'dekat', 'cuba', 'lama', 'jauh']);
  assert.deepEqual(ids(filterPlaces(PLACES, 'loved', '', null)), ['semalam', 'jauh', 'lama', 'dekat', 'cuba']);
  assert.deepEqual(ids(filterPlaces(PLACES, 'recent', '', null)), ['semalam', 'dekat', 'jauh', 'lama']);
  assert.deepEqual(ids(filterPlaces(PLACES, 'overdue', '', null)), ['lama', 'jauh', 'dekat', 'semalam']);
  assert.deepEqual(ids(filterPlaces(PLACES, 'want', '', null)), ['cuba']);
  assert.deepEqual(ids(filterPlaces(PLACES, 'loved', ' JAU ', null)), ['jauh']);
  assert.deepEqual(ids(PLACES), before);
});

test('suggestions are different places, with reasons, and skip last night', () => {
  const three = suggestPlaces(PLACES, HERE, NOW);
  assert.deepEqual(three.map((s) => s.place.id), ['dekat', 'jauh', 'cuba']);
  assert.ok(three.every((s) => s.reason));
  assert.deepEqual(suggestPlaces(PLACES, null, NOW).map((s) => s.place.id), ['jauh', 'cuba', 'lama']);
  assert.deepEqual(suggestPlaces([PLACES[2]], null, NOW).map((s) => s.place.id), ['semalam']);
  assert.deepEqual(suggestPlaces([], HERE, NOW), []);
});

test('a wanted place that has been reviewed is no longer wanted', () => {
  assert.deepEqual(filterPlaces([place('x', 4, 3, 3, { status: 'want' })], 'want', '', null), []);
});

test('a save the server never accepted becomes a draft again', async () => {
  globalThis.localStorage = new Proxy({}, {
    get: (store, key) => ({
      getItem: (k) => store[k] ?? null,
      setItem: (k, v) => { store[k] = v; },
      removeItem: (k) => { delete store[k]; },
    })[key] ?? store[key],
  });
  const drafts = await vite.ssrLoadModule('/src/utils/drafts.ts');
  const never = new Promise(() => {});
  const send = (docId, draftKey, extra, saved = never) =>
    drafts.keepUntilSaved({ docId, draftKey, value: docId, path: `/${docId}`, ...extra }, saved);
  const settle = (server) => drafts.settleSent(drafts.readSentKeys(), (id) => server[id] ?? null);
  const settled = () => new Promise((resolve) => setTimeout(resolve));

  // Something new: refused when the server does not have it.
  send('added', 'record:a');
  send('refused', 'record:b');
  send('blocked', 'record:c');
  drafts.writeDraft('record:c', 'newer');
  assert.equal(settle({ added: 5 }), '/refused');
  assert.deepEqual(['a', 'b', 'c'].map((k) => drafts.readDraft(`record:${k}`)), [null, 'refused', 'newer']);
  assert.deepEqual(drafts.readSentKeys(), ['sent:blocked:record']);
  drafts.clearDrafts();
  assert.deepEqual(Object.keys(localStorage), []);

  // An edit: refused when the server's copy has not changed. A deleted record has nothing to edit.
  send('same', 'place:same', { before: 5 });
  send('changed', 'place:changed', { before: 5 });
  send('deleted', 'place:deleted', { before: 5 });
  send('undated', 'review:undated', { before: 0 });
  assert.equal(settle({ same: 5, changed: 6, undated: 0 }), '/same');
  assert.deepEqual(
    ['place:same', 'place:changed', 'place:deleted', 'review:undated'].map(drafts.readDraft),
    ['same', null, null, 'undated']
  );
  assert.deepEqual(drafts.readSentKeys(), []);
  drafts.clearDrafts();

  // Edited before the first save got an answer: it has to be added again, with the later text.
  send('x', 'place:new', { path: '/add' });
  send('x', 'place:x', { path: '/edit', before: 7, value: 'later' });
  assert.equal(settle({}), '/add');
  assert.equal(drafts.readDraft('place:new'), 'later');
  drafts.clearDrafts();

  // While the app is open, the answer settles it. An earlier answer leaves a later save alone.
  send('live', 'place:live', { before: 1 }, Promise.reject(new Error('no')));
  send('twice', 'place:twice', { before: 1 }, Promise.resolve());
  send('twice', 'place:twice', { before: 2, value: 'second' });
  await settled();
  assert.equal(drafts.readDraft('place:live'), 'live');
  assert.deepEqual(drafts.readSentKeys(), ['sent:twice:place']);
  assert.equal(settle({ twice: 1 }), '/twice');
  assert.equal(drafts.readDraft('place:twice'), 'second');
});
