import { supabase } from "../lib/supabase";
import { ADMIN_SETTINGS_RECORD_ID } from "./security";

const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_KEY_BITS = 256;
const RATE_LIMIT_KEY = "admin_pin_rl_state";
const STATIC_SESSION_KEY = "admin_static_session_active";
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 60_000;

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

/**
 * Generates a portable salted PBKDF2-SHA256 hash verifiable in both browsers and Node.js.
 * Format: pbkdf2:<iterations>:<saltHex>:<hashHex>
 */
export async function hashPinPortable(pin: string): Promise<string> {
  const saltBytes = crypto.getRandomValues(new Uint8Array(16));
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(pin),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    PBKDF2_KEY_BITS
  );
  return `pbkdf2:${PBKDF2_ITERATIONS}:${bytesToHex(saltBytes)}:${bytesToHex(new Uint8Array(derivedBits))}`;
}

/**
 * Verifies a PIN against a portable PBKDF2-SHA256 hash in constant time.
 */
export async function verifyPinPortable(pin: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") {
    return false;
  }
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10_000 || !saltHex || !expectedHex) {
    return false;
  }
  try {
    const saltBytes = hexToBytes(saltHex);
    const expectedBytes = hexToBytes(expectedHex);
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(pin),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: saltBytes as BufferSource,
        iterations,
        hash: "SHA-256",
      },
      keyMaterial,
      expectedBytes.length * 8
    );
    return constantTimeEqual(new Uint8Array(derivedBits), expectedBytes);
  } catch {
    return false;
  }
}

export function checkClientRateLimit(): { blocked: boolean; retryAfterSec: number } {
  try {
    const raw = sessionStorage.getItem(RATE_LIMIT_KEY);
    if (!raw) return { blocked: false, retryAfterSec: 0 };
    const parsed = JSON.parse(raw) as { count?: number; windowStart?: number };
    const count = Number(parsed?.count || 0);
    const windowStart = Number(parsed?.windowStart || 0);
    const now = Date.now();
    if (now - windowStart > WINDOW_MS) {
      return { blocked: false, retryAfterSec: 0 };
    }
    if (count >= MAX_ATTEMPTS) {
      const remaining = Math.ceil(Math.max(0, WINDOW_MS - (now - windowStart)) / 1000) || 1;
      return { blocked: true, retryAfterSec: remaining };
    }
    return { blocked: false, retryAfterSec: 0 };
  } catch {
    return { blocked: false, retryAfterSec: 0 };
  }
}

function recordClientFailedAttempt() {
  try {
    const now = Date.now();
    const raw = sessionStorage.getItem(RATE_LIMIT_KEY);
    const parsed = raw ? (JSON.parse(raw) as { count?: number; windowStart?: number }) : null;
    if (!parsed || !parsed.windowStart || now - parsed.windowStart > WINDOW_MS) {
      sessionStorage.setItem(RATE_LIMIT_KEY, JSON.stringify({ count: 1, windowStart: now }));
    } else {
      sessionStorage.setItem(
        RATE_LIMIT_KEY,
        JSON.stringify({ count: Number(parsed.count || 0) + 1, windowStart: parsed.windowStart })
      );
    }
  } catch {
    // ignore storage errors
  }
}

function clearClientFailedAttempts() {
  try {
    sessionStorage.removeItem(RATE_LIMIT_KEY);
  } catch {
    // ignore
  }
}

export function setStaticSessionUnlocked(unlocked: boolean) {
  try {
    sessionStorage.removeItem(STATIC_SESSION_KEY);
    if (unlocked) {
      localStorage.setItem(STATIC_SESSION_KEY, "true");
    } else {
      localStorage.removeItem(STATIC_SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function isStaticSessionUnlocked(): boolean {
  try {
    return (
      localStorage.getItem(STATIC_SESSION_KEY) === "true" ||
      sessionStorage.getItem(STATIC_SESSION_KEY) === "true"
    );
  } catch {
    return false;
  }
}

async function fetchAdminPinMetadata(): Promise<{
  row: Record<string, any> | null;
  meta: Record<string, any>;
  adminPinHash: string | null;
}> {
  const { data, error } = await supabase
    .from("invoices")
    .select("*")
    .eq("id", ADMIN_SETTINGS_RECORD_ID)
    .maybeSingle();

  if (error) {
    throw error;
  }

  let meta: Record<string, any> = {};
  if (typeof data?.email === "string" && data.email.trim().startsWith("{")) {
    try {
      meta = JSON.parse(data.email);
    } catch {
      meta = {};
    }
  }

  const hash =
    typeof meta?.adminPinHash === "string" && meta.adminPinHash.includes(":")
      ? meta.adminPinHash
      : null;

  return { row: data || null, meta, adminPinHash: hash };
}

/**
 * Checks whether a PIN hash is already configured in Supabase (used on static deployments like Vercel).
 */
export async function getStaticAuthStatus(): Promise<{ needsSetup: boolean }> {
  const { adminPinHash } = await fetchAdminPinMetadata();
  return { needsSetup: !adminPinHash };
}

/**
 * One-time first-run PIN setup on static hosting (stores only salted PBKDF2 hash in Supabase).
 */
export async function setupPinStatic(
  pin: string
): Promise<{ ok: boolean; error?: string; conflict?: boolean }> {
  if (!/^\d{4}$/.test(pin)) {
    return { ok: false, error: "সঠিক ৪ ডিজিটের সংখ্যার পিন দিন।" };
  }
  const limit = checkClientRateLimit();
  if (limit.blocked) {
    return {
      ok: false,
      error: `অনেকবার চেষ্টা হয়েছে। ${limit.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
    };
  }

  const { row, meta, adminPinHash } = await fetchAdminPinMetadata();
  if (adminPinHash) {
    return { ok: false, conflict: true, error: "পিন ইতিমধ্যেই সেট করা আছে।" };
  }

  const nextHash = await hashPinPortable(pin);
  const nextMeta = JSON.stringify({
    ...meta,
    adminPinHash: nextHash,
    updatedAt: Math.max(Date.now(), Number(meta?.updatedAt || 0) + 1),
  });

  const { error } = await supabase.from("invoices").upsert({
    id: ADMIN_SETTINGS_RECORD_ID,
    name: "__ADMIN_SETTINGS__",
    email: nextMeta,
    phone: row?.phone || "00000000000",
    referralCode: row?.referralCode || "ADMIN",
    teamCode: row?.teamCode || "ADMIN",
    teamLeader: row?.teamLeader || "",
    teamTrainer: row?.teamTrainer || "",
    cashback: row?.cashback || "0",
    amountPaid: row?.amountPaid || "0",
    paymentMethod: row?.paymentMethod || "Bkash",
    companyName: row?.companyName || "Unity Earning",
    companyWebsite: row?.companyWebsite || "www.unityearning.com",
    transactionId: row?.transactionId || "ADMIN-CONFIG",
    date: row?.date || new Date().toISOString(),
    logoUrl: row?.logoUrl || "",
  });

  if (error) {
    return { ok: false, error: "পিন সংরক্ষণ করতে সমস্যা হয়েছে।" };
  }

  clearClientFailedAttempts();
  setStaticSessionUnlocked(true);
  return { ok: true };
}

/**
 * Verifies a 4-digit PIN against Supabase's salted PBKDF2 hash on static deployments (e.g., Vercel).
 */
export async function loginPinStatic(
  pin: string
): Promise<{ ok: boolean; error?: string; needsSetup?: boolean }> {
  const limit = checkClientRateLimit();
  if (limit.blocked) {
    return {
      ok: false,
      error: `অনেকবার ভুল পিন দেওয়া হয়েছে। ${limit.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
    };
  }

  if (!/^\d{4}$/.test(pin)) {
    recordClientFailedAttempt();
    return { ok: false, error: "ভুল পিন, আবার চেষ্টা করুন" };
  }

  const { adminPinHash } = await fetchAdminPinMetadata();
  if (!adminPinHash) {
    return {
      ok: false,
      needsSetup: true,
      error: "আগে নতুন ৪ ডিজিটের পিন সেট করুন।",
    };
  }

  if (!adminPinHash.startsWith("pbkdf2:")) {
    return {
      ok: false,
      error: "পিন ফরম্যাট আপডেট প্রয়োজন। মূল সার্ভারে একবার লগইন করুন।",
    };
  }

  const valid = await verifyPinPortable(pin, adminPinHash);
  if (!valid) {
    recordClientFailedAttempt();
    return { ok: false, error: "ভুল পিন, আবার চেষ্টা করুন" };
  }

  clearClientFailedAttempts();
  setStaticSessionUnlocked(true);
  return { ok: true };
}
