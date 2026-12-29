// The browser may not follow Google's short links itself, so this small function does it.
// Phone links carry only a place ID, no coordinates. Google's embed page has the pin for that ID.

const SHORT_LINK = /https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|share\.google)\/([\w-]+)/;
const PLACE_ID = /0x[0-9a-f]{1,16}(?::|%3A)0x[0-9a-f]{1,16}/gi;

const isGoogle = (url: string): boolean =>
  /^https:\/\/((www|maps)\.)?google\.com(\.my)?[/?]/.test(url);

const followShortLink = async (link: string): Promise<string | null> => {
  const [, host, code] = link.match(SHORT_LINK) ?? [];
  if (!code) return link;
  const address = host === 'share.google' ? `www.google.com/share.google?q=${code}` : `${host}/${code}`;
  const response = await fetch(`https://${address}`, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
  return response.headers.get('location');
};

const findPlace = async (id: string): Promise<string | null> => {
  const response = await fetch(`https://www.google.com/maps/embed?pb=!1m3!3m2!1m1!1s${id}`, {
    signal: AbortSignal.timeout(5000),
  });
  const page = await response.text();
  // ["<id>","<name, address>",[<latitude>,<longitude>]. The ID may differ: Google merges duplicate places.
  const pin = page.match(/\["0x[0-9a-f]+:0x[0-9a-f]+","(?:[^"\\]|\\.)*",\[(-?[\d.]+),(-?[\d.]+)\]/);
  return pin && `${pin[1]}, ${pin[2]}`;
};

/** Links shared from Google Search carry a name and another kind of ID. Search the name, but accept only that ID. */
const findSearchedPlace = async (name: string, id: string): Promise<string | null> => {
  const response = await fetch(`https://www.google.com/maps?${new URLSearchParams({ q: name, output: 'embed' })}`, {
    signal: AbortSignal.timeout(5000),
  });
  const page = await response.text();
  // "<id>",null,[<latitude>,<longitude>], in ten-millionths of a degree.
  const pin = page.split(`"${id}",null,[`)[1]?.match(/^(-?\d+),(-?\d+)\]/);
  return pin ? `${(Number(pin[1]) / 1e7).toFixed(7)}, ${(Number(pin[2]) / 1e7).toFixed(7)}` : null;
};

/** Replies with text that parseLocation can read: coordinates, or a full link that holds them. */
export async function GET(request: Request): Promise<Response> {
  const link = new URL(request.url, 'https://localhost').searchParams.get('link') ?? '';
  try {
    const url = await followShortLink(link);
    if (!url || !isGoogle(url)) return Response.json({ location: null }, { status: 404 });

    const { searchParams } = new URL(url);
    const searchId = searchParams.get('kgmid');
    if (searchId) {
      const location = await findSearchedPlace(searchParams.get('q') ?? '', searchId);
      return Response.json({ location }, { status: location ? 200 : 404 });
    }

    // In directions, the last place is the destination.
    const id = url.match(PLACE_ID)?.at(-1)?.replace(/%3A/i, ':').toLowerCase();
    const location = id && !/!3d-?\d/.test(url) ? await findPlace(id) : url;
    return Response.json({ location }, { status: location ? 200 : 404 });
  } catch (error) {
    console.error('Google Maps link failed:', error);
    return Response.json({ location: null }, { status: 502 });
  }
}
