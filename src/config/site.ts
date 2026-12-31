type Site = {
  locale: "id-ID";
  brand: string | null;
  whatsapp: string | null;
  email: string;
  publicUrl: string | null;
  company: {
    name: string;
    address: string;
    phone: string;
  };
};
// Only pnpm release:build publishes this origin. Other builds stay out of search engines.
export const site: Site = {
  locale: "id-ID",
  brand: "POLARU",
  whatsapp: "62882020637104",
  email: "agency@polaru.id",
  publicUrl: "https://polaru.id",
  // Shown in the footer together with email.
  company: {
    name: "CV ARKANA TRISINERGI",
    address:
      "Gerilya II No. 25, Desa/Kelurahan Palampitan Hulu, Kec. Amuntai Tengah, Kab. Hulu Sungai Utara, Provinsi Kalimantan Selatan, 71419",
    phone: "0882020637104",
  },
};
