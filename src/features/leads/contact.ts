import { checkFields } from "./validate";
import { challenge, VerificationError } from "./turnstile";
import { documentLang, translator } from "../../i18n";

const t = translator(documentLang());

const controls = {
  name: [
    "nama",
    t(
      "Nama harus terdiri dari 2–100 karakter.",
      "Name must be 2–100 characters long.",
    ),
  ],
  businessName: [
    "bisnis",
    t(
      "Periksa nama bisnis, maksimal 150 karakter.",
      "Check the business name, 150 characters at most.",
    ),
  ],
  email: [
    "email",
    t(
      "Periksa alamat email, misalnya nama@example.com.",
      "Check the email address, for example name@example.com.",
    ),
  ],
  phone: [
    "telepon",
    t(
      "Periksa nomor telepon dan kode negara.",
      "Check the phone number and country code.",
    ),
  ],
  serviceInterest: [
    "layanan",
    t("Pilih layanan dari daftar.", "Choose a service from the list."),
  ],
  message: [
    "pesan",
    t(
      "Tulis pesan sepanjang 10–1.500 karakter.",
      "Write a message of 10–1,500 characters.",
    ),
  ],
  privacyAcknowledged: [
    "privasi",
    t(
      "Konfirmasikan bahwa Anda sudah membaca draf privasi.",
      "Confirm that you have read the privacy draft.",
    ),
  ],
} as const;

export function initContact(form: HTMLFormElement) {
  const { sitekey } = form.dataset;
  const fields = form.querySelector("fieldset")!;
  const button = form.querySelector<HTMLButtonElement>("button[type=submit]")!;
  const status = form.querySelector<HTMLElement>("[role=status]")!;
  const errors = form.querySelector<HTMLElement>("#errors")!;
  const list = errors.querySelector("ul")!;
  const container = form.querySelector<HTMLElement>("#challenge")!;
  const input = (id: string) =>
    form.querySelector<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >("#" + id)!;
  let previous = "";
  let submissionId = "";
  let busy = false;
  let retryAt = 0;
  function reset() {
    status.textContent = "";
    errors.hidden = true;
    list.replaceChildren();
    for (const field of form.querySelectorAll("[aria-invalid]")) {
      field.removeAttribute("aria-invalid");
      const hints = field.getAttribute("aria-describedby")!.split(" ").slice(1);
      if (hints.length) field.setAttribute("aria-describedby", hints.join(" "));
      else field.removeAttribute("aria-describedby");
    }
  }
  function showErrors(issues: Record<string, unknown>) {
    for (const [key, [id, message]] of Object.entries(controls)) {
      if (!Object.hasOwn(issues, key)) continue;
      const link = document.createElement("a");
      link.id = "error-" + id;
      link.href = "#" + id;
      link.textContent =
        key === "email" && issues[key] === "contact_required"
          ? t(
              "Isi email atau nomor telepon.",
              "Enter an email address or phone number.",
            )
          : message;
      const field = input(id);
      field.setAttribute("aria-invalid", "true");
      const hint = field.getAttribute("aria-describedby");
      field.setAttribute(
        "aria-describedby",
        hint ? link.id + " " + hint : link.id,
      );
      const item = document.createElement("li");
      item.append(link);
      list.append(item);
    }
    if (!list.childElementCount) return false;
    errors.hidden = false;
    errors.focus();
    return true;
  }
  function feedback(message: string) {
    status.textContent = message;
    status.focus();
  }
  function lock(value: boolean) {
    busy = value;
    fields.disabled = value;
    button.disabled = value;
  }
  function cooldown() {
    const remaining = Math.ceil((retryAt - Date.now()) / 1000);
    if (remaining > 0) {
      button.disabled = true;
      button.textContent = t(
        `Tunggu ${remaining} detik`,
        `Wait ${remaining} seconds`,
      );
      window.setTimeout(cooldown, 1000);
    } else {
      button.disabled = false;
      button.textContent = t("Coba lagi", "Try again");
      status.textContent = t(
        "Anda dapat mencoba lagi sekarang.",
        "You can try again now.",
      );
    }
  }
  form.addEventListener("input", () => {
    if (!busy && Date.now() >= retryAt) reset();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (busy || button.disabled) return;
    reset();
    const data = {
      name: input("nama").value.trim(),
      businessName: input("bisnis").value.trim() || null,
      email: input("email").value.trim() || null,
      phone: input("telepon").value.trim() || null,
      serviceInterest: input("layanan").value || null,
      message: input("pesan").value.trim(),
      privacyAcknowledged:
        form.querySelector<HTMLInputElement>("#privasi")!.checked,
      sourcePath: "/kontak",
    };
    if (showErrors(checkFields(data))) return;
    if (!sitekey) {
      status.textContent = t(
        "Isian lengkap. Tidak ada data yang dikirim.",
        "Entry complete. No data was sent.",
      );
      return;
    }
    lock(true);
    let verifying = true;
    let accepted = false;
    try {
      const snapshot = JSON.stringify(data);
      if (previous !== snapshot) {
        submissionId = crypto.randomUUID();
        previous = snapshot;
      }
      button.textContent = t("Memverifikasi…", "Verifying…");
      status.textContent = t(
        "Jika kotak verifikasi muncul, centang untuk mengirim isian.",
        "If a verification box appears, tick it to send your entry.",
      );
      const turnstileToken = await challenge(container, sitekey, (message) => {
        status.textContent = message;
      });
      verifying = false;
      button.textContent = t("Mengirim…", "Sending…");
      status.textContent = t(
        "Sedang mengirim isian. Biarkan halaman ini terbuka.",
        "Sending your entry. Keep this page open.",
      );
      const body = JSON.stringify({ ...data, submissionId, turnstileToken });
      if (new TextEncoder().encode(body).length > 8192)
        return feedback(
          t(
            "Isian terlalu besar. Persingkat pesan dan coba lagi.",
            "Your entry is too large. Shorten the message and try again.",
          ),
        );
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        redirect: "error",
        signal: AbortSignal.timeout(25000),
      });
      const result = await response.json();
      if (
        (response.status === 201 || response.status === 200) &&
        result?.ok === true &&
        typeof result.requestId === "string" &&
        result.requestId
      ) {
        accepted = true;
        form.reset();
        previous = "";
        button.hidden = true;
        fields.classList.remove("grid");
        fields.hidden = true;
        form.querySelector("h2")!.textContent = t(
          "Pengiriman selesai",
          "Submission complete",
        );
        feedback(
          t(
            "Isian uji sudah diterima. Anda tidak perlu mengirimnya lagi.",
            "Your test entry has been received. You do not need to send it again.",
          ),
        );
        return;
      }
      switch (response.status) {
        case 422:
          if (result?.fieldErrors && showErrors(result.fieldErrors)) return;
          return feedback(
            t(
              "Isian belum diterima. Periksa data dan ulangi verifikasi.",
              "Your entry was not accepted. Check the details and verify again.",
            ),
          );
        case 413:
          return feedback(
            t(
              "Isian terlalu besar. Persingkat pesan dan coba lagi.",
              "Your entry is too large. Shorten the message and try again.",
            ),
          );
        case 403:
          return feedback(
            t(
              "Verifikasi ditolak. Coba lagi untuk memulai verifikasi baru.",
              "Verification was rejected. Try again to start a new verification.",
            ),
          );
        case 409:
          previous = "";
          button.textContent = t(
            "Kirim sebagai permintaan baru",
            "Send as a new request",
          );
          return feedback(
            t(
              "Nomor pengiriman sudah digunakan untuk isian lain. Periksa isian sebelum mengirim permintaan baru.",
              "This submission number was already used for another entry. Check your entry before sending a new request.",
            ),
          );
        case 429: {
          const seconds = Number(response.headers.get("Retry-After"));
          retryAt =
            Date.now() +
            (Number.isInteger(seconds) && seconds > 0 && seconds <= 600
              ? seconds
              : 60) *
              1000;
          return feedback(
            t(
              "Terlalu banyak percobaan. Tunggu hingga tombol aktif kembali.",
              "Too many attempts. Wait until the button is active again.",
            ),
          );
        }
        default:
          feedback(
            t(
              "Pengiriman belum terkonfirmasi. Coba lagi tanpa mengubah isian agar tidak terkirim dua kali.",
              "Submission is not confirmed. Try again without changing your entry so it is not sent twice.",
            ),
          );
      }
    } catch (error) {
      if (verifying && error instanceof VerificationError)
        return feedback(error.message);
      feedback(
        verifying
          ? t(
              "Verifikasi tidak selesai. Periksa koneksi dan coba lagi.",
              "Verification was not completed. Check your connection and try again.",
            )
          : t(
              "Pengiriman belum terkonfirmasi. Coba lagi tanpa mengubah isian agar tidak terkirim dua kali.",
              "Submission is not confirmed. Try again without changing your entry so it is not sent twice.",
            ),
      );
    } finally {
      if (!accepted) {
        lock(false);
        if (retryAt > Date.now()) cooldown();
        else if (previous) button.textContent = t("Coba lagi", "Try again");
      }
    }
  });
  lock(false);
}
