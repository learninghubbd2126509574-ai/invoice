import { InvoiceData, InvoiceTemplate } from "../types";

export const ADMIN_SETTINGS_RECORD_ID = "__admin_settings__";
export const CSRF_HEADER_NAME = "X-Requested-With";
export const CSRF_HEADER_VALUE = "UnityInvoiceStudio";

const ALLOWED_PAYMENT_METHODS: ReadonlySet<InvoiceData["paymentMethod"]> = new Set([
  "Bkash",
  "Nagad",
  "Rocket",
  "Upay",
  "Bank",
  "Upi",
  "Google pay",
]);

const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;

/**
 * Validates that an image URL is safe to render in an <img> tag.
 * Blocks javascript:, vbscript:, data:text/html, and data:image/svg+xml.
 */
export function isSafeImageSrc(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.length > 2_000_000) return false;

  if (SAFE_DATA_IMAGE_RE.test(trimmed)) {
    return true;
  }

  // Allow single-slash same-origin relative paths (block protocol-relative //)
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return !/[<>"'\s]/.test(trimmed);
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function sanitizeImageSrc(url: unknown): string {
  return isSafeImageSrc(url) ? url.trim() : "";
}

function clampString(value: unknown, maxLen: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

/**
 * Normalizes and validates an invoice ID used in links and database lookups.
 */
export function sanitizeInvoiceId(rawId: unknown): string {
  if (typeof rawId !== "string") return "";
  const cleaned = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  if (!cleaned || cleaned === ADMIN_SETTINGS_RECORD_ID || !SAFE_ID_RE.test(cleaned)) {
    return "";
  }
  return cleaned;
}

/**
 * Normalizes a referral/student code into a safe shareable short code.
 */
export function buildCleanInvoiceId(referralCode: string | undefined): string {
  const safeCode = (referralCode || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "")
    .slice(0, 48);
  const shortCode =
    safeCode.length > 3
      ? safeCode
      : Math.floor(100000 + Math.random() * 900000).toString();
  return `UE${shortCode}`;
}

/**
 * Safely constructs a verification share URL without breaking on URL #hashes or special characters.
 */
export function buildShareUrl(
  id: string,
  template: InvoiceTemplate,
  regularAdmissionFee?: string
): string {
  if (typeof window === "undefined" || !id) return "";
  const safeTpl: InvoiceTemplate = template === "formal" ? "formal" : "classic";
  const basePath = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  params.set("id", id);
  params.set("tpl", safeTpl);
  if (safeTpl === "formal" && typeof regularAdmissionFee === "string") {
    const cleanFee = regularAdmissionFee.replace(/[^\d.]/g, "").trim();
    if (/^\d{1,7}(\.\d{1,2})?$/.test(cleanFee) && Number(cleanFee) > 0) {
      params.set("af", cleanFee);
    }
  }
  return `${basePath}?${params.toString()}`;
}

/**
 * Validates untrusted invoice payloads (from URL data_ param, API, or DB) into a safe InvoiceData shape.
 */
export function sanitizeInvoiceRecord(raw: unknown): InvoiceData | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;

  const rawMethod = typeof obj.paymentMethod === "string" ? obj.paymentMethod.trim() : "";
  const paymentMethod: InvoiceData["paymentMethod"] = ALLOWED_PAYMENT_METHODS.has(
    rawMethod as InvoiceData["paymentMethod"]
  )
    ? (rawMethod as InvoiceData["paymentMethod"])
    : "Bkash";

  const template: InvoiceTemplate = obj.template === "formal" ? "formal" : "classic";
  const logoUrl = sanitizeImageSrc(obj.logoUrl);
  const avatarUrl = sanitizeImageSrc(obj.avatarUrl);

  const sanitized: InvoiceData = {
    id: sanitizeInvoiceId(obj.id) || clampString(obj.id, 64),
    name: clampString(obj.name, 120),
    email: clampString(obj.email, 160),
    phone: clampString(obj.phone, 40),
    referralCode: clampString(obj.referralCode, 60),
    teamCode: clampString(obj.teamCode, 60),
    teamLeader: clampString(obj.teamLeader, 120),
    teamTrainer: clampString(obj.teamTrainer, 120),
    cashback: clampString(obj.cashback, 40),
    amountPaid: clampString(obj.amountPaid, 40),
    paymentMethod,
    companyName: clampString(obj.companyName, 120, "Unity Earning"),
    companyWebsite: clampString(obj.companyWebsite, 160, "www.unityearning.com"),
    transactionId: clampString(obj.transactionId, 60),
    date: clampString(obj.date, 80),
    template,
  };

  if (logoUrl) sanitized.logoUrl = logoUrl;
  if (avatarUrl) sanitized.avatarUrl = avatarUrl;
  const createdAt = clampString(obj.createdAt, 64);
  if (createdAt) sanitized.createdAt = createdAt;
  const regularAdmissionFee = clampString(obj.regularAdmissionFee, 40);
  if (regularAdmissionFee) sanitized.regularAdmissionFee = regularAdmissionFee;

  return sanitized;
}

export function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get("content-type") || "";
  return ct.toLowerCase().includes("application/json");
}

export function secureApiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (!headers.has(CSRF_HEADER_NAME)) {
    headers.set(CSRF_HEADER_NAME, CSRF_HEADER_VALUE);
  }
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(url, {
    ...init,
    credentials: "include",
    headers,
  });
}
