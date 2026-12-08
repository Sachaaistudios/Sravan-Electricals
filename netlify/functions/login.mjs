import { handle } from "../lib/handler.mjs";
import { blobStore } from "../lib/blob-store.mjs";

export default (req) => handle(req, blobStore());

// Few attempts per visitor, to stop password guessing.
export const config = {
  path: ["/auth/login", "/auth/password"],
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] }
};
