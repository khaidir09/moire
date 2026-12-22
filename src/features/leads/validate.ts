const limits = {
  submissionId: 36,
  name: 100,
  businessName: 150,
  email: 254,
  phone: 24,
  serviceInterest: 64,
  message: 1500,
  turnstileToken: 2048,
  sourcePath: 100,
  utmSource: 100,
  utmMedium: 100,
  utmCampaign: 100,
};
const services = [
  "strategi",
  "kreatif-sosial",
  "website-otomasi",
  "pertumbuhan-terpadu",
];
const uuid =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const emailPattern =
  /^[a-z0-9_%+'-]+(?:\.[a-z0-9_%+'-]+)*@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i;

export function validateLead(input: unknown) {
  return validate(input, true);
}
export function checkFields(input: unknown) {
  const result = validate(input, false);
  return result.ok ? {} : result.errors;
}
function validate(input: unknown, transport: boolean) {
  const errors: Record<string, string> = {};
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (key) =>
        !Object.hasOwn(limits, key) &&
        key !== "privacyAcknowledged" &&
        key !== "budgetRange",
    )
  )
    return {
      ok: false as const,
      errors: { form: "invalid" } as Record<string, string>,
    };
  const data = input as Record<string, unknown>;
  function field(key: keyof typeof limits, min = 0) {
    const raw = data[key] ?? "";
    const value = typeof raw === "string" ? raw.trim() : "";
    const size = [...value].length;
    if (
      typeof raw !== "string" ||
      size < min ||
      size > limits[key] ||
      /[\p{Cs}\p{Cc}]/u.test(
        key === "message" ? value.replace(/[\r\n\t]/g, "") : value,
      )
    )
      errors[key] = "invalid";
    return value;
  }
  const submissionId = transport ? field("submissionId", 36).toLowerCase() : "";
  if (transport && !uuid.test(submissionId)) errors.submissionId = "invalid";
  const email = field("email");
  if (email && (!emailPattern.test(email) || email.indexOf("@") > 64))
    errors.email = "invalid";
  const rawPhone = field("phone");
  const phone = rawPhone
    .replace(/[ ()-]/g, "")
    .replace(/^0/, "+62")
    .replace(/^62/, "+62");
  if (rawPhone && !/^\+[1-9]\d{7,14}$/.test(phone)) errors.phone = "invalid";
  if (!email && !rawPhone) errors.email = "contact_required";
  const serviceInterest = field("serviceInterest");
  if (serviceInterest && !services.includes(serviceInterest))
    errors.serviceInterest = "invalid";
  const sourcePath = field("sourcePath");
  if (sourcePath && sourcePath !== "/kontak") errors.sourcePath = "invalid";
  if (data.budgetRange != null) errors.budgetRange = "invalid";
  if (data.privacyAcknowledged !== true)
    errors.privacyAcknowledged = "required";
  const turnstileToken = field("turnstileToken", transport ? 1 : 0);
  const lead = {
    submissionId,
    name: field("name", 2),
    businessName: field("businessName") || null,
    email: email || null,
    phone: phone || null,
    serviceInterest: serviceInterest || null,
    message: field("message", 10),
    sourcePath: sourcePath || null,
    utmSource: field("utmSource") || null,
    utmMedium: field("utmMedium") || null,
    utmCampaign: field("utmCampaign") || null,
  };
  if (Object.keys(errors).length) return { ok: false as const, errors };
  return { ok: true as const, lead, turnstileToken };
}
