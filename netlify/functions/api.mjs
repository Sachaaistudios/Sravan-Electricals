import { handle } from "../lib/handler.mjs";
import { blobStore } from "../lib/blob-store.mjs";

export default (req) => handle(req, blobStore());

export const config = {
  path: "/api/*",
  rateLimit: { windowLimit: 120, windowSize: 60, aggregateBy: ["ip", "domain"] }
};
