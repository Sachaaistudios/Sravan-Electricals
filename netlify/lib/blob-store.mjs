import { getStore } from "@netlify/blobs";

export function blobStore() {
  const blobs = getStore({ name: "shop", consistency: "strong" });
  return {
    get: (key) => blobs.get(key, { type: "json" }),
    set: (key, value) => blobs.setJSON(key, value),
    async getFile(key) {
      const found = await blobs.getWithMetadata(key, { type: "arrayBuffer" });
      return found && { data: found.data, type: found.metadata.type };
    },
    setFile: (key, data, type) => blobs.set(key, new Blob([data]), { metadata: { type } }),
    delete: (key) => blobs.delete(key),
    list: async (prefix) => (await blobs.list({ prefix })).blobs.map((b) => b.key)
  };
}
