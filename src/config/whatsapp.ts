import { translator, type Lang } from "../i18n";
import { site } from "./site";

// The message stays generic. Never add form values to this URL.
const message = (lang: Lang) => {
  const t = translator(lang);
  return (
    t("Halo", "Hello") +
    (site.brand ? " " + site.brand : "") +
    t(
      ", saya ingin berkonsultasi tentang pemasaran digital untuk bisnis saya.",
      ", I would like a consultation about digital marketing for my business.",
    )
  );
};

export function whatsappLink(number: string | null, lang: Lang = "id") {
  if (number === null) return undefined;
  if (!/^628\d{8,11}$/.test(number))
    throw new Error("Tulis nomor WhatsApp dengan format 628 tanpa tanda baca.");
  return {
    href:
      "https://wa.me/" + number + "?text=" + encodeURIComponent(message(lang)),
    label: number.replace(/^62(\d{3})(\d{4})(\d+)$/, "+62 $1-$2-$3"),
  };
}
export const getWhatsapp = (lang: Lang) => whatsappLink(site.whatsapp, lang);
