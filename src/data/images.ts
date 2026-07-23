/**
 * Seed imagery. These are Unsplash photo ids used to give the seeded catalogue
 * realistic product photography — the owner replaces them via the admin Media
 * Library, at which point these constants stop being referenced.
 */

const U = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

export const PHOTO = {
  ringBox: "1512163143273-bde0e3cc7407",
  pearlNecklace: "1515562141207-7a88fb7ce338",
  stoneEarrings: "1535632066927-ab7c9ab60908",
  diamondBracelet: "1573408301185-9146fe634ad0",
  goldHoops: "1584302179602-e4c3d3fd629d",
  silverPendant: "1589128777073-263566ae5e4d",
  wristBracelet: "1596944924616-7b38e7cfac36",
  layeredNecklace: "1599643478518-a784e5dc4c8f",
  chainBracelet: "1602173574767-37ac01994b2a",
  diamondRing: "1605100804763-247f67b3557e",
  goldRings: "1608042314453-ae338d80c427",
  daintyNecklace: "1611652022419-a9419f74343d",
  goldEarrings: "1617038220319-276d3cfab638",
  pendantModel: "1620656798579-1984d9e87df7",
} as const;

export type PhotoKey = keyof typeof PHOTO;

/** Portrait product shot. */
export const product = (key: PhotoKey) => U(PHOTO[key], 800, 1000);
/** Square thumbnail for the category rail. */
export const thumb = (key: PhotoKey) => U(PHOTO[key], 240, 240);
/** Wide banner / hero. */
export const banner = (key: PhotoKey) => U(PHOTO[key], 1600, 900);
/** Promo tile. */
export const tile = (key: PhotoKey) => U(PHOTO[key], 800, 500);
