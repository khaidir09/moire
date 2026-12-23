import { checkFields } from "./validate";
import { challenge, VerificationError } from "./turnstile";

const controls = {
  name: ["nama", "Nama harus terdiri dari 2–100 karakter."],
  businessName: ["bisnis", "Periksa nama bisnis, maksimal 150 karakter."],
  email: ["email", "Periksa alamat email, misalnya nama@example.com."],
  phone: ["telepon", "Periksa nomor telepon dan kode negara."],
  serviceInterest: ["layanan", "Pilih layanan dari daftar."],
  message: ["pesan", "Tulis pesan sepanjang 10–1.500 karakter."],
  privacyAcknowledged: [
    "privasi",
    "Konfirmasikan bahwa Anda sudah membaca draf privasi.",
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
          ? "Isi email atau nomor telepon."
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
      button.textContent = "Tunggu " + remaining + " detik";
      window.setTimeout(cooldown, 1000);
    } else {
      button.disabled = false;
      button.textContent = "Coba lagi";
      status.textContent = "Anda dapat mencoba lagi sekarang.";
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
      status.textContent = "Isian lengkap. Tidak ada data yang dikirim.";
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
      button.textContent = "Memverifikasi…";
      status.textContent =
        "Jika kotak verifikasi muncul, centang untuk mengirim isian.";
      const turnstileToken = await challenge(container, sitekey, (message) => {
        status.textContent = message;
      });
      verifying = false;
      button.textContent = "Mengirim…";
      status.textContent =
        "Sedang mengirim isian. Biarkan halaman ini terbuka.";
      const body = JSON.stringify({ ...data, submissionId, turnstileToken });
      if (new TextEncoder().encode(body).length > 8192)
        return feedback("Isian terlalu besar. Persingkat pesan dan coba lagi.");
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
        form.querySelector("h2")!.textContent = "Pengiriman selesai";
        feedback(
          "Isian uji sudah diterima. Anda tidak perlu mengirimnya lagi.",
        );
        return;
      }
      switch (response.status) {
        case 422:
          if (result?.fieldErrors && showErrors(result.fieldErrors)) return;
          return feedback(
            "Isian belum diterima. Periksa data dan ulangi verifikasi.",
          );
        case 413:
          return feedback(
            "Isian terlalu besar. Persingkat pesan dan coba lagi.",
          );
        case 403:
          return feedback(
            "Verifikasi ditolak. Coba lagi untuk memulai verifikasi baru.",
          );
        case 409:
          previous = "";
          button.textContent = "Kirim sebagai permintaan baru";
          return feedback(
            "Nomor pengiriman sudah digunakan untuk isian lain. Periksa isian sebelum mengirim permintaan baru.",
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
            "Terlalu banyak percobaan. Tunggu hingga tombol aktif kembali.",
          );
        }
        default:
          feedback(
            "Pengiriman belum terkonfirmasi. Coba lagi tanpa mengubah isian agar tidak terkirim dua kali.",
          );
      }
    } catch (error) {
      if (verifying && error instanceof VerificationError)
        return feedback(error.message);
      feedback(
        verifying
          ? "Verifikasi tidak selesai. Periksa koneksi dan coba lagi."
          : "Pengiriman belum terkonfirmasi. Coba lagi tanpa mengubah isian agar tidak terkirim dua kali.",
      );
    } finally {
      if (!accepted) {
        lock(false);
        if (retryAt > Date.now()) cooldown();
        else if (previous) button.textContent = "Coba lagi";
      }
    }
  });
  lock(false);
}
