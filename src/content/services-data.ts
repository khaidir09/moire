import { getCollection } from "astro:content";
import type { Lang } from "../i18n";
export async function getServices(lang: Lang) {
  return (await getCollection("services", ({ data }) => !data.draft))
    .sort((a, b) => a.data.order - b.data.order)
    .map(({ id, data: { en, ...data } }) => ({
      id,
      data: lang === "en" ? { ...data, ...en } : data,
    }));
}
