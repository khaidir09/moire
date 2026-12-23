import { getCollection } from "astro:content";
export async function getServices() {
  return (await getCollection("services", ({ data }) => !data.draft)).sort(
    (a, b) => a.data.order - b.data.order,
  );
}
