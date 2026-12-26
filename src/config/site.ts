type Site = {
  locale: "id-ID";
  brand: string | null;
  whatsapp: string | null;
  email: string;
  publicUrl: string | null;
};
// Only pnpm release:build publishes this origin. Other builds stay out of search engines.
export const site: Site = {
  locale: "id-ID",
  brand: "POLARU",
  whatsapp: "6285174347441",
  email: "hello@polaru.id",
  publicUrl: "https://polaru.id",
};
