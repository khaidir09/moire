import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
const text = z.string().trim().min(1);
const list = z.array(text).min(1);
const copy = {
  title: text,
  description: text,
  problem: text,
  deliverables: list,
  exclusions: list,
  steps: list,
};
export const collections = {
  services: defineCollection({
    loader: glob({
      base: "./src/content/services",
      pattern: "*.json",
      generateId: ({ entry }) =>
        z
          .string()
          .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
          .parse(entry.slice(0, -5)),
    }),
    schema: z.object({
      order: z.number().int().positive(),
      ...copy,
      en: z.object(copy),
      draft: z.boolean(),
    }),
  }),
};
