import { site } from "./site";

// The message stays generic. Never add form values to this URL.
const message =
  "Halo" +
  (site.brand ? " " + site.brand : "") +
  ", saya ingin berkonsultasi tentang pemasaran digital untuk bisnis saya.";

export function whatsappLink(number: string | null) {
  if (number === null) return undefined;
  if (!/^628\d{8,11}$/.test(number))
    throw new Error("Tulis nomor WhatsApp dengan format 628 tanpa tanda baca.");
  return {
    href: "https://wa.me/" + number + "?text=" + encodeURIComponent(message),
    label: number.replace(/^62(\d{3})(\d{4})(\d+)$/, "+62 $1-$2-$3"),
  };
}
export const whatsapp = whatsappLink(site.whatsapp);
