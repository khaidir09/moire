type Site = {
  locale: "id-ID";
  brand: string | null;
  whatsapp: string | null;
  publicUrl: string | null;
};
// A null publicUrl keeps every build out of search engines until D01 is complete.
export const site: Site = {
  locale: "id-ID",
  brand: "POLARU",
  whatsapp: "6285165119810",
  publicUrl: null,
};
