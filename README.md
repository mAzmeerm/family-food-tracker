# Family Food Tracker

A private food journal for my family: the places we have eaten, where they are, and what each of us thought.

| Home | Place and reviews | Add a review | Map |
|---|---|---|---|
| ![List of places with photos and ratings](docs/home.png) | ![A place with its family reviews](docs/details.png) | ![Choosing a reviewer and a star rating](docs/review.png) | ![A selected place on the map](docs/map.png) |

> **There is no public demo.** The app holds my family's own data, so only our account can open it. The screenshots use made-up places and reviews.

## What it does

- Save a place with photos, an address and an exact map pin
- Find places by name, paste a location from Google Maps, or use GPS
- Rate and review as any family member, with a live family average
- Search, sort and see everything on one map
- Install it on a phone and browse offline

## How it is built

| Part | Used |
|---|---|
| App | React 19, TypeScript, Vite, Tailwind CSS 4, installable PWA |
| Sign-in and data | Firebase Authentication, Cloud Firestore |
| Photos | Cloudinary, resized on the phone before upload |
| Map | Leaflet and MapLibre with [OpenFreeMap](https://openfreemap.org) |
| Place search | [Photon](https://photon.komoot.io), with Nominatim as backup and for the address of a pin |
| Hosting | Vercel |

Some details I cared about:

- **Private by rule, not by hiding buttons.** Firestore rules accept only the family account and check every field that is written. Security headers limit where code and data can load from.
- **One live copy of the data.** All pages share it and it stays on the device, so moving between pages does not download it again.
- **Accurate pins.** The tip of the pin is the saved point, and the address follows the pin unless you typed your own.
- **Free to run.** The map and search need no keys, and everything else fits in free plans.

## Run your own copy

This repo is set up for one family. To use it for yours, create your own Firebase and Cloudinary projects.

1. Install with `npm install`.
2. In Firebase, enable **Email/Password** sign-in, create a Firestore database and register a web app.
3. In Cloudinary, create an **unsigned** upload preset limited to images, with a maximum file size.
4. Copy `.env.example` to `.env` and fill it in.
5. In **Authentication → Users**, add one account for the family. Replace the UID in `firestore.rules` with that account's **User UID**. A wrong UID locks everyone out until you correct it.
6. Deploy the rules: `firebase deploy --only firestore`.
7. Run `npm run dev` and open `http://localhost:3000`.

Before changing the live app:

```bash
npm run lint
npm test
npm run build
```

To host it on Vercel, import the repo and add the same `.env` values under **Settings → Environment Variables**. Then add your domain in Firebase under **Authentication → Settings → Authorized domains**.

If you change the map or search provider, also update the allowed hosts in `vercel.json` (and in `firebase.json` if you use Firebase Hosting).

### Common problems

| Problem | Check |
|---|---|
| `Missing Firebase environment variables` | `.env` is filled in, then restart Vite. On Vercel, check the environment variables and redeploy |
| "This account can't open the food journal" | The account's UID is in `firestore.rules`, and the rules are deployed to the right project |
| A place cannot be found | Paste its coordinates or full link from Google Maps |

<details>
<summary>Firestore data structure</summary>

### `restaurants/{restaurantId}`

- `name`: string
- `latitude`: number
- `longitude`: number
- `address`: string | null
- `imageUrl`: string | null (older records)
- `photos`: list of photo URLs, up to 6 in the app
- `createdAt`: timestamp
- `updatedAt`: timestamp

### `reviews/{reviewId}`

- `restaurantId`: string
- `memberId`: string
- `memberName`: string
- `rating`: number from 1–5
- `feedback`: string
- `createdAt`: timestamp
- `updatedAt`: timestamp

### `family_members/{memberId}`

- `name`: string
- `createdAt`: timestamp

If `family_members` is empty, the app adds a few default names.

</details>
