import { localTripImage } from "./local-trip-images.ts";

const ACCOUNT = "junjieblob";
const CONTAINER = "images";
const PREFIX = "travel";
const TOKYO_2025_RECEIPTS = new Set([
  "japanese-store-receipt-in-hand.png",
  "wechat-pay-receipt-japan-store.png",
  "japanese-store-receipt-handheld.png",
  "japanese-store-receipt-handheld-2.jpeg",
]);

export function tripImage(slug: string, filename: string): string {
  const origin = `https://${ACCOUNT}.blob.core.windows.net/${CONTAINER}`;
  const encodedFilename = encodeURIComponent(filename);
  if (slug === "tokyo-2025" && TOKYO_2025_RECEIPTS.has(filename)) {
    return `${origin}/${encodedFilename}`;
  }
  return localTripImage(slug, filename) ??
    `${origin}/${PREFIX}/${encodeURIComponent(slug)}/${encodedFilename}`;
}
