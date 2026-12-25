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
const { photoUrl, parseLocation, getGoogleMapsUrl, calculateAverageRating } =
  await vite.ssrLoadModule('/src/utils/helpers.ts');

test('photoUrl resizes Cloudinary photos only', () => {
  assert.equal(
    photoUrl('https://res.cloudinary.com/demo/image/upload/v1/a.jpg', 640),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_640/v1/a.jpg'
  );
  assert.equal(photoUrl('https://example.com/a.jpg', 640), 'https://example.com/a.jpg');
});

test('Google Maps link opens the exact pin', () => {
  assert.equal(
    getGoogleMapsUrl(3.0738, 101.5183),
    'https://www.google.com/maps/search/?api=1&query=3.0738,101.5183'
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
  ]) {
    assert.deepEqual(parseLocation(input), expected, input);
  }
});

test('parseLocation rejects what it cannot place', () => {
  for (const input of ['', 'https://maps.app.goo.gl/abc123', 'Jalan 3.5, 101', '93.1, 101.5', '%']) {
    assert.equal(parseLocation(input), null, input);
  }
});

test('average ignores invalid ratings', () => {
  assert.deepEqual(calculateAverageRating([]), { average: null, count: 0 });
  assert.deepEqual(calculateAverageRating([{ rating: 5 }, { rating: 4 }, { rating: 4 }, { rating: 9 }]), {
    average: 4.3,
    count: 3,
  });
});
