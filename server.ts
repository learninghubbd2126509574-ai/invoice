// Prevent unhandled promise rejections or exceptions from crashing the server
process.on("unhandledRejection", (reason, promise) => {
  console.error("Unhandled Rejection at:", promise, "reason:", reason);
});
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
});

import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

const app = express();
const PORT = 3000;

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Baseline HTTP security headers (iframe embedding allowed for AI Studio preview)
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

// Body parsing with size cap for base64 logos/screenshots
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ limit: "12mb", extended: true }));

// --- CONSTANTS & VALIDATION HELPERS ---
const ADMIN_SETTINGS_FILE = path.join(process.cwd(), ".admin-settings.json");
const ADMIN_SETTINGS_ID = "__admin_settings__";
const SESSION_COOKIE_NAME = "admin_session";
const CSRF_HEADER_NAME = "x-requested-with";
const CSRF_HEADER_VALUE = "UnityInvoiceStudio";
const SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000; // Persistent until explicit logout (1 year)
const MAX_ACTIVE_SESSIONS = 10;
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_LOGIN_ATTEMPTS = 5;

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const PIN_FORMAT_RE = /^\d{4}$/;
const ALLOWED_IMAGE_MIMES = new Set(["image/png", "image/jpeg", "image/jpg", "image/webp"]);
const SAFE_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;
const ALLOWED_PAYMENT_METHODS = new Set([
  "Bkash",
  "Nagad",
  "Rocket",
  "Upay",
  "Bank",
  "Upi",
  "Google pay",
]);

function isSafeImageSrc(url: unknown): url is string {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 2_000_000) return false;
  if (SAFE_DATA_IMAGE_RE.test(trimmed)) return true;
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

function clampString(value: unknown, maxLen: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLen);
}

function sanitizeStringList(value: unknown, maxItems = 100, maxItemLen = 100): string[] {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item === "string") {
      const cleaned = item.trim().slice(0, maxItemLen);
      if (cleaned) unique.add(cleaned);
    }
    if (unique.size >= maxItems) break;
  }
  return Array.from(unique);
}

function sanitizeInvoicePayload(raw: unknown, forcedId?: string): Record<string, any> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  const rawId = forcedId ?? obj.id;
  const candidateId =
    typeof rawId === "string" && rawId.trim()
      ? rawId.trim()
      : `inv_${crypto.randomBytes(8).toString("hex")}`;

  if (!SAFE_ID_RE.test(candidateId) || candidateId === ADMIN_SETTINGS_ID) {
    return null;
  }

  const rawMethod = typeof obj.paymentMethod === "string" ? obj.paymentMethod.trim() : "";
  const paymentMethod = ALLOWED_PAYMENT_METHODS.has(rawMethod) ? rawMethod : "Bkash";
  const template = obj.template === "formal" ? "formal" : "classic";

  const cleaned: Record<string, any> = {
    id: candidateId,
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

  if (typeof obj.logoUrl === "string" && obj.logoUrl.trim()) {
    cleaned.logoUrl = isSafeImageSrc(obj.logoUrl) ? obj.logoUrl.trim() : "";
  }
  if (typeof obj.avatarUrl === "string" && obj.avatarUrl.trim()) {
    cleaned.avatarUrl = isSafeImageSrc(obj.avatarUrl) ? obj.avatarUrl.trim() : "";
  }
  if (typeof obj.createdAt === "string" && obj.createdAt.trim()) {
    cleaned.createdAt = clampString(obj.createdAt, 64);
  }
  if (typeof obj.regularAdmissionFee === "string" && obj.regularAdmissionFee.trim()) {
    cleaned.regularAdmissionFee = clampString(obj.regularAdmissionFee, 40);
  }

  return cleaned;
}

// --- SUPABASE INITIALIZATION ---
let supabase: any = null;
let supabaseInitialized = false;

const supabaseUrl = process.env.SUPABASE_URL || "https://yxtnoaaqefgkflrkzcfy.supabase.co";
const supabaseAnonKey =
  process.env.SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl4dG5vYWFxZWZna2Zscmt6Y2Z5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODk5MTczNjYsImV4cCI6MjEwNTQ5MzM2Nn0.Cy2CKI2izgiWFHxhBB4_5eBJWmowokBiat5lnbsfV2M";

if (supabaseUrl && supabaseAnonKey) {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    supabaseInitialized = true;
    console.log("Supabase client initialized on backend.");
  } catch (e) {
    console.error("Error initializing Supabase client:", e);
  }
} else {
  console.warn("Supabase credentials not found. Falling back to memory storage.");
}

// In-memory fallback database
const memoryDb: Record<string, any> = {};

// --- GEMINI INITIALIZATION ---
let ai: any = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  console.log("Gemini API initialized on backend.");
}

// --- AUTH, SESSIONS, CSRF & RATE LIMITING ---
interface SessionEntry {
  createdAt: number;
  expiresAt: number;
}

const activeSessions = new Map<string, SessionEntry>();
const failedAttemptsByIp = new Map<string, { count: number; windowStart: number }>();

function pruneExpiredAuthState() {
  const now = Date.now();
  for (const [token, entry] of activeSessions.entries()) {
    if (entry.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
  for (const [ip, rec] of failedAttemptsByIp.entries()) {
    if (now - rec.windowStart > RATE_LIMIT_WINDOW_MS) {
      failedAttemptsByIp.delete(ip);
    }
  }
}

setInterval(pruneExpiredAuthState, 5 * 60 * 1000).unref();

const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_KEY_LEN = 32;

function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .pbkdf2Sync(pin, Buffer.from(salt, "hex"), PBKDF2_ITERATIONS, PBKDF2_KEY_LEN, "sha256")
    .toString("hex");
  return `pbkdf2:${PBKDF2_ITERATIONS}:${salt}:${derived}`;
}

function verifyPinHash(pin: string, storedHash: string): { valid: boolean; needsUpgrade: boolean } {
  const parts = storedHash.split(":");

  // Portable PBKDF2-SHA256 format: pbkdf2:<iterations>:<saltHex>:<hashHex>
  if (parts.length === 4 && parts[0] === "pbkdf2") {
    const iterations = Number(parts[1]);
    const saltHex = parts[2];
    const expectedHex = parts[3];
    if (!Number.isFinite(iterations) || iterations < 10_000 || !saltHex || !expectedHex) {
      return { valid: false, needsUpgrade: false };
    }
    try {
      const expected = Buffer.from(expectedHex, "hex");
      const derived = crypto.pbkdf2Sync(
        pin,
        Buffer.from(saltHex, "hex"),
        iterations,
        expected.length,
        "sha256"
      );
      if (derived.length !== expected.length) {
        return { valid: false, needsUpgrade: false };
      }
      return { valid: crypto.timingSafeEqual(derived, expected), needsUpgrade: false };
    } catch {
      return { valid: false, needsUpgrade: false };
    }
  }

  // Legacy scrypt format: <salt>:<hashHex> (auto-upgraded to portable pbkdf2 on login)
  if (parts.length === 2) {
    const [salt, expectedHex] = parts;
    if (!salt || !expectedHex) return { valid: false, needsUpgrade: false };
    try {
      const derived = crypto.scryptSync(pin, salt, 64);
      const expected = Buffer.from(expectedHex, "hex");
      if (derived.length !== expected.length) return { valid: false, needsUpgrade: false };
      const ok = crypto.timingSafeEqual(derived, expected);
      return { valid: ok, needsUpgrade: ok };
    } catch {
      return { valid: false, needsUpgrade: false };
    }
  }

  return { valid: false, needsUpgrade: false };
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const pairs = cookieHeader.split(";");
  for (const pair of pairs) {
    const idx = pair.indexOf("=");
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  return req.secure || proto.includes("https") || process.env.NODE_ENV === "production";
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const secure = isHttpsRequest(req);
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    `Max-Age=${maxAge}`,
  ];
  if (secure) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(req: Request, res: Response) {
  const secure = isHttpsRequest(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    "Path=/",
    "HttpOnly",
    "Max-Age=0",
  ];
  if (secure) {
    parts.push("SameSite=None", "Secure", "Partitioned");
  } else {
    parts.push("SameSite=Lax");
  }
  res.setHeader("Set-Cookie", parts.join("; "));
}

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function getSessionToken(req: Request): string | null {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  return token && token.length >= 32 ? token : null;
}

function isAuthenticated(req: Request): boolean {
  const token = getSessionToken(req);
  if (!token) return false;
  const entry = activeSessions.get(token);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

async function isAuthenticatedAsync(req: Request): Promise<boolean> {
  if (isAuthenticated(req)) return true;
  const token = getSessionToken(req);
  if (!token) return false;
  const tokenHash = hashSessionToken(token);
  try {
    const existing = await readStoredAdminSettings();
    const list = Array.isArray(existing?.adminSessionHashes) ? existing.adminSessionHashes : [];
    const now = Date.now();
    for (const item of list) {
      if (
        item &&
        typeof item.hash === "string" &&
        typeof item.expiresAt === "number" &&
        item.expiresAt > now &&
        timingSafeStringEqual(tokenHash, item.hash)
      ) {
        activeSessions.set(token, {
          createdAt: typeof item.createdAt === "number" ? item.createdAt : now,
          expiresAt: item.expiresAt,
        });
        return true;
      }
    }
  } catch (err) {
    console.warn("Session hydration check warning:", err);
  }
  return false;
}

async function createSession(req: Request, res: Response): Promise<string> {
  pruneExpiredAuthState();
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  const entry: SessionEntry = { createdAt: now, expiresAt: now + SESSION_TTL_MS };
  activeSessions.set(token, entry);
  setSessionCookie(req, res, token);

  try {
    const existing = (await readStoredAdminSettings()) || normalizeStoredSettings({});
    const validExisting = (existing.adminSessionHashes || []).filter(
      (item) => item && typeof item.hash === "string" && item.expiresAt > now
    );
    const nextSessions = [
      ...validExisting,
      { hash: hashSessionToken(token), createdAt: now, expiresAt: entry.expiresAt },
    ].slice(-MAX_ACTIVE_SESSIONS);
    await writeStoredAdminSettings({
      ...existing,
      adminSessionHashes: nextSessions,
      updatedAt: Math.max(now, existing.updatedAt + 1),
    });
  } catch (err) {
    console.warn("Could not persist admin session hash:", err);
  }

  return token;
}

async function revokeSession(req: Request, res: Response): Promise<void> {
  const token = getSessionToken(req);
  if (token) {
    activeSessions.delete(token);
    const tokenHash = hashSessionToken(token);
    try {
      const existing = await readStoredAdminSettings();
      if (existing && Array.isArray(existing.adminSessionHashes)) {
        const now = Date.now();
        const filtered = existing.adminSessionHashes.filter(
          (item) =>
            item &&
            typeof item.hash === "string" &&
            item.expiresAt > now &&
            !timingSafeStringEqual(tokenHash, item.hash)
        );
        await writeStoredAdminSettings({
          ...existing,
          adminSessionHashes: filtered,
          updatedAt: Math.max(now, existing.updatedAt + 1),
        });
      }
    } catch (err) {
      console.warn("Could not revoke persisted session hash:", err);
    }
  }
  clearSessionCookie(req, res);
}

function getClientIp(req: Request): string {
  const fwd = req.headers["x-forwarded-for"];
  if (typeof fwd === "string" && fwd.trim()) {
    return fwd.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function checkRateLimit(req: Request): { blocked: boolean; retryAfterSec: number } {
  const ip = getClientIp(req);
  const now = Date.now();
  const rec = failedAttemptsByIp.get(ip);
  if (!rec || now - rec.windowStart > RATE_LIMIT_WINDOW_MS) {
    return { blocked: false, retryAfterSec: 0 };
  }
  if (rec.count >= MAX_LOGIN_ATTEMPTS) {
    const remainingMs = Math.max(0, RATE_LIMIT_WINDOW_MS - (now - rec.windowStart));
    return { blocked: true, retryAfterSec: Math.ceil(remainingMs / 1000) || 1 };
  }
  return { blocked: false, retryAfterSec: 0 };
}

function recordFailedAttempt(req: Request) {
  const ip = getClientIp(req);
  const now = Date.now();
  const rec = failedAttemptsByIp.get(ip);
  if (!rec || now - rec.windowStart > RATE_LIMIT_WINDOW_MS) {
    failedAttemptsByIp.set(ip, { count: 1, windowStart: now });
  } else {
    rec.count += 1;
  }
}

function clearFailedAttempts(req: Request) {
  failedAttemptsByIp.delete(getClientIp(req));
}

function requireCsrfProtection(req: Request, res: Response, next: NextFunction) {
  const customHeader = req.get(CSRF_HEADER_NAME);
  if (customHeader === CSRF_HEADER_VALUE) {
    return next();
  }
  const origin = req.get("origin");
  const host = req.get("x-forwarded-host") || req.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host.toLowerCase();
      const expectedHost = host.split(",")[0].trim().toLowerCase();
      if (originHost === expectedHost) {
        return next();
      }
    } catch {
      // fall through to reject
    }
  }
  return res.status(403).json({ error: "Cross-site request blocked." });
}

async function requireAdminAuth(req: Request, res: Response, next: NextFunction) {
  const ok = await isAuthenticatedAsync(req);
  if (!ok) {
    return res.status(401).json({ error: "Authentication required." });
  }
  return next();
}

// --- PERSISTENT ADMIN SETTINGS HELPERS (KEEPS adminPinHash & adminSessionHashes PRIVATE) ---
interface StoredSessionHash {
  hash: string;
  createdAt: number;
  expiresAt: number;
}

interface StoredAdminSettings {
  tlList: string[];
  trList: string[];
  selectedTl: string;
  selectedTr: string;
  logoUrl: string;
  hasLogo: boolean;
  invoiceTemplate: "classic" | "formal";
  regularAdmissionFee?: string;
  demoPurgedV2: boolean;
  updatedAt: number;
  adminPinHash?: string;
  adminSessionHashes?: StoredSessionHash[];
}

function normalizeSessionHashes(raw: unknown): StoredSessionHash[] {
  if (!Array.isArray(raw)) return [];
  const now = Date.now();
  return raw
    .filter(
      (item): item is StoredSessionHash =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as any).hash === "string" &&
        (item as any).hash.length === 64 &&
        typeof (item as any).expiresAt === "number" &&
        (item as any).expiresAt > now
    )
    .map((item) => ({
      hash: item.hash,
      createdAt: typeof item.createdAt === "number" ? item.createdAt : now,
      expiresAt: item.expiresAt,
    }))
    .slice(-MAX_ACTIVE_SESSIONS);
}

function stripPrivateSettings(settings: StoredAdminSettings | null) {
  if (!settings) return null;
  const { adminPinHash: _pin, adminSessionHashes: _sessions, ...publicSettings } = settings;
  return publicSettings;
}

function normalizeStoredSettings(raw: any): StoredAdminSettings {
  const tlList = sanitizeStringList(raw?.tlList);
  const trList = sanitizeStringList(raw?.trList);
  let selectedTl = clampString(raw?.selectedTl, 120);
  let selectedTr = clampString(raw?.selectedTr, 120);
  if (selectedTl && !tlList.includes(selectedTl)) selectedTl = tlList[0] || "";
  if (selectedTr && !trList.includes(selectedTr)) selectedTr = trList[0] || "";
  const logoUrl = isSafeImageSrc(raw?.logoUrl) ? raw.logoUrl.trim() : "";
  const updatedAt =
    typeof raw?.updatedAt === "number" && Number.isFinite(raw.updatedAt) ? raw.updatedAt : 0;
  const adminPinHash =
    typeof raw?.adminPinHash === "string" && raw.adminPinHash.includes(":")
      ? raw.adminPinHash
      : undefined;
  const adminSessionHashes = normalizeSessionHashes(raw?.adminSessionHashes);

  return {
    tlList,
    trList,
    selectedTl,
    selectedTr,
    logoUrl,
    hasLogo: typeof raw?.hasLogo === "boolean" ? raw.hasLogo : Boolean(logoUrl),
    invoiceTemplate: raw?.invoiceTemplate === "formal" ? "formal" : "classic",
    regularAdmissionFee: clampString(raw?.regularAdmissionFee, 40),
    demoPurgedV2: Boolean(raw?.demoPurgedV2),
    updatedAt,
    ...(adminPinHash ? { adminPinHash } : {}),
    ...(adminSessionHashes.length > 0 ? { adminSessionHashes } : {}),
  };
}

async function readStoredAdminSettings(): Promise<StoredAdminSettings | null> {
  let best: StoredAdminSettings | null = null;

  if (fs.existsSync(ADMIN_SETTINGS_FILE)) {
    try {
      const raw = JSON.parse(fs.readFileSync(ADMIN_SETTINGS_FILE, "utf-8"));
      best = normalizeStoredSettings(raw);
    } catch {
      // Ignore corrupt local file
    }
  }

  if (memoryDb[ADMIN_SETTINGS_ID]) {
    const mem = normalizeStoredSettings(memoryDb[ADMIN_SETTINGS_ID]);
    if (!best || mem.updatedAt >= best.updatedAt) {
      const preservedHash = mem.adminPinHash || best?.adminPinHash;
      best = { ...mem, ...(preservedHash ? { adminPinHash: preservedHash } : {}) };
    } else if (!best.adminPinHash && mem.adminPinHash) {
      best.adminPinHash = mem.adminPinHash;
    }
  }

  if (supabaseInitialized && supabase) {
    try {
      const { data, error } = await supabase
        .from("invoices")
        .select("*")
        .eq("id", ADMIN_SETTINGS_ID)
        .maybeSingle();

      if (data && !error) {
        let parsedEmail: any = {};
        if (typeof data.email === "string" && data.email.trim().startsWith("{")) {
          try {
            parsedEmail = JSON.parse(data.email);
          } catch {
            parsedEmail = {};
          }
        }
        const sbSettings = normalizeStoredSettings({
          tlList: parsedEmail.tlList,
          trList: parsedEmail.trList,
          selectedTl:
            typeof parsedEmail.selectedTl === "string"
              ? parsedEmail.selectedTl
              : data.teamLeader || "",
          selectedTr:
            typeof parsedEmail.selectedTr === "string"
              ? parsedEmail.selectedTr
              : data.teamTrainer || "",
          logoUrl: typeof data.logoUrl === "string" ? data.logoUrl : "",
          hasLogo:
            typeof parsedEmail.hasLogo === "boolean"
              ? parsedEmail.hasLogo
              : Boolean(data.logoUrl),
          invoiceTemplate: parsedEmail.invoiceTemplate,
          regularAdmissionFee:
            typeof parsedEmail.regularAdmissionFee === "string"
              ? parsedEmail.regularAdmissionFee
              : "",
          demoPurgedV2: Boolean(parsedEmail.demoPurgedV2),
          updatedAt: typeof parsedEmail.updatedAt === "number" ? parsedEmail.updatedAt : 1,
          adminPinHash:
            typeof parsedEmail.adminPinHash === "string" ? parsedEmail.adminPinHash : undefined,
          adminSessionHashes: normalizeSessionHashes(parsedEmail.adminSessionHashes),
        });

        if (!best || sbSettings.updatedAt >= best.updatedAt) {
          const preservedHash = sbSettings.adminPinHash || best?.adminPinHash;
          const preservedSessions =
            sbSettings.adminSessionHashes && sbSettings.adminSessionHashes.length > 0
              ? sbSettings.adminSessionHashes
              : best?.adminSessionHashes;
          best = {
            ...sbSettings,
            ...(preservedHash ? { adminPinHash: preservedHash } : {}),
            ...(preservedSessions && preservedSessions.length > 0
              ? { adminSessionHashes: preservedSessions }
              : {}),
          };
          memoryDb[ADMIN_SETTINGS_ID] = best;
        } else {
          if (!best.adminPinHash && sbSettings.adminPinHash) {
            best.adminPinHash = sbSettings.adminPinHash;
          }
          if (
            (!best.adminSessionHashes || best.adminSessionHashes.length === 0) &&
            sbSettings.adminSessionHashes &&
            sbSettings.adminSessionHashes.length > 0
          ) {
            best.adminSessionHashes = sbSettings.adminSessionHashes;
          }
        }
      }
    } catch (sbErr) {
      console.warn("Supabase GET admin-settings warning:", sbErr);
    }
  }

  return best;
}

async function writeStoredAdminSettings(next: StoredAdminSettings): Promise<void> {
  memoryDb[ADMIN_SETTINGS_ID] = next;

  try {
    fs.writeFileSync(ADMIN_SETTINGS_FILE, JSON.stringify(next, null, 2), "utf-8");
  } catch (fsErr) {
    console.warn("Could not write .admin-settings.json:", fsErr);
  }

  if (supabaseInitialized && supabase) {
    try {
      const encodedMeta = JSON.stringify({
        tlList: next.tlList,
        trList: next.trList,
        selectedTl: next.selectedTl,
        selectedTr: next.selectedTr,
        hasLogo: Boolean(next.logoUrl),
        invoiceTemplate: next.invoiceTemplate,
        regularAdmissionFee: next.regularAdmissionFee || "",
        demoPurgedV2: true,
        updatedAt: next.updatedAt,
        ...(next.adminPinHash ? { adminPinHash: next.adminPinHash } : {}),
        ...(next.adminSessionHashes && next.adminSessionHashes.length > 0
          ? { adminSessionHashes: next.adminSessionHashes }
          : {}),
      });

      const { error } = await supabase.from("invoices").upsert({
        id: ADMIN_SETTINGS_ID,
        name: "__ADMIN_SETTINGS__",
        email: encodedMeta,
        phone: "00000000000",
        referralCode: "ADMIN",
        teamCode: "ADMIN",
        teamLeader: next.selectedTl || "",
        teamTrainer: next.selectedTr || "",
        cashback: "0",
        amountPaid: "0",
        paymentMethod: "Bkash",
        companyName: "Unity Earning",
        companyWebsite: "www.unityearning.com",
        transactionId: "ADMIN-CONFIG",
        date: new Date().toISOString(),
        logoUrl: next.logoUrl || "",
      });

      if (error) {
        console.warn("Supabase POST admin-settings error:", error.message);
      }
    } catch (sbErr) {
      console.warn("Supabase POST admin-settings exception:", sbErr);
    }
  }
}

async function getAuthSetupStatus(): Promise<{ needsSetup: boolean; envConfigured: boolean }> {
  const envPin = (process.env.ADMIN_PIN || "").trim();
  if (envPin.length > 0) {
    return { needsSetup: false, envConfigured: true };
  }
  const existing = await readStoredAdminSettings();
  return { needsSetup: !existing?.adminPinHash, envConfigured: false };
}

// --- API ENDPOINTS ---

// Health Check (no internal error text exposed)
app.get("/api/health", async (req, res) => {
  let tableStatus = "untested";
  if (supabaseInitialized && supabase) {
    try {
      const { error } = await supabase.from("invoices").select("id").limit(1);
      tableStatus = error ? "unavailable" : "ready";
    } catch {
      tableStatus = "unavailable";
    }
  }

  res.json({
    status: "ok",
    supabase: supabaseInitialized ? "connected" : "fallback",
    supabaseTable: tableStatus,
    gemini: Boolean(ai) ? "enabled" : "disabled",
  });
});

// Auth Status
app.get("/api/auth/status", async (req, res) => {
  try {
    const authenticated = await isAuthenticatedAsync(req);
    const { needsSetup } = await getAuthSetupStatus();
    return res.json({ authenticated, needsSetup });
  } catch (err) {
    console.error("Auth status error:", err);
    return res.status(500).json({ error: "Could not check login status." });
  }
});

// First-Run One-Time Admin PIN Setup (active only when ADMIN_PIN env is unset and no PIN hash exists)
app.post("/api/auth/setup", requireCsrfProtection, async (req, res) => {
  try {
    const limit = checkRateLimit(req);
    if (limit.blocked) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      return res.status(429).json({
        error: "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।",
      });
    }

    const { needsSetup, envConfigured } = await getAuthSetupStatus();
    if (envConfigured || !needsSetup) {
      return res.status(409).json({ error: "পিন ইতিমধ্যেই সেট করা আছে।" });
    }

    const pin = typeof req.body?.pin === "string" ? req.body.pin.trim() : "";
    if (!PIN_FORMAT_RE.test(pin)) {
      return res.status(400).json({ error: "সঠিক ৪ ডিজিটের সংখ্যার পিন দিন।" });
    }

    const existing = (await readStoredAdminSettings()) || normalizeStoredSettings({});
    const updated: StoredAdminSettings = {
      ...existing,
      adminPinHash: hashPin(pin),
      updatedAt: Math.max(Date.now(), existing.updatedAt + 1),
    };
    await writeStoredAdminSettings(updated);

    clearFailedAttempts(req);
    await createSession(req, res);
    return res.json({ success: true, authenticated: true });
  } catch (err) {
    console.error("Auth setup error:", err);
    return res.status(500).json({ error: "পিন সেট করতে সমস্যা হয়েছে।" });
  }
});

// Admin PIN Login
app.post("/api/auth/login", requireCsrfProtection, async (req, res) => {
  try {
    const limit = checkRateLimit(req);
    if (limit.blocked) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      return res.status(429).json({
        error: `অনেকবার ভুল পিন দেওয়া হয়েছে। ${limit.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
      });
    }

    const pin = typeof req.body?.pin === "string" ? req.body.pin.trim() : "";
    if (!PIN_FORMAT_RE.test(pin)) {
      recordFailedAttempt(req);
      return res.status(401).json({ error: "ভুল পিন, আবার চেষ্টা করুন" });
    }

    const envPin = (process.env.ADMIN_PIN || "").trim();
    let valid = false;

    if (envPin.length > 0) {
      valid = timingSafeStringEqual(pin, envPin);
    } else {
      const existing = await readStoredAdminSettings();
      if (!existing?.adminPinHash) {
        return res.status(409).json({
          error: "আগে নতুন ৪ ডিজিটের পিন সেট করুন।",
          needsSetup: true,
        });
      }
      const check = verifyPinHash(pin, existing.adminPinHash);
      valid = check.valid;
      if (check.valid && check.needsUpgrade) {
        const upgraded: StoredAdminSettings = {
          ...existing,
          adminPinHash: hashPin(pin),
          updatedAt: Math.max(Date.now(), existing.updatedAt + 1),
        };
        await writeStoredAdminSettings(upgraded);
      }
    }

    if (!valid) {
      recordFailedAttempt(req);
      return res.status(401).json({ error: "ভুল পিন, আবার চেষ্টা করুন" });
    }

    clearFailedAttempts(req);
    await createSession(req, res);
    return res.json({ success: true, authenticated: true });
  } catch (err) {
    console.error("Auth login error:", err);
    return res.status(500).json({ error: "লগইন করতে সমস্যা হয়েছে।" });
  }
});

// Admin Logout
app.post("/api/auth/logout", requireCsrfProtection, async (req, res) => {
  await revokeSession(req, res);
  return res.json({ success: true });
});

// Parse User Details from Image/Screenshot using Gemini Vision (Admin only)
app.post(
  "/api/parse-details-image",
  requireCsrfProtection,
  requireAdminAuth,
  async (req, res) => {
    try {
      const image = typeof req.body?.image === "string" ? req.body.image.trim() : "";
      if (!image) {
        return res.status(400).json({ error: "Missing image data." });
      }

      if (!ai) {
        return res.status(503).json({ error: "Image extraction service is not configured." });
      }

      let mimeType = "image/png";
      let cleanBase64 = image;
      const mimeMatch = image.match(/^data:([^;]+);base64,(.+)$/s);
      if (mimeMatch) {
        mimeType = mimeMatch[1].toLowerCase().trim();
        cleanBase64 = mimeMatch[2].trim();
      }

      if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
        return res.status(400).json({ error: "Only PNG, JPEG, or WebP images are supported." });
      }

      if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
        return res.status(400).json({ error: "Invalid image encoding." });
      }

      const estimatedBytes = Math.floor((cleanBase64.replace(/\s+/g, "").length * 3) / 4);
      if (estimatedBytes === 0 || estimatedBytes > 10 * 1024 * 1024) {
        return res.status(400).json({ error: "Image exceeds the 10 MB limit." });
      }

      const promptText = `
You are an expert OCR and data extraction agent.
Extract the following fields if they exist in the text in the image:
- Name
- Email
- Phone
- Referral Code
- Balance

Format the result strictly as a raw JSON object:
{
  "name": "",
  "email": "",
  "phone": "",
  "referralCode": "",
  "balance": ""
}
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64.replace(/\s+/g, ""),
            },
          },
          {
            text: promptText,
          },
        ],
        config: {
          responseMimeType: "application/json",
        },
      });

      const parsedRaw = JSON.parse((response.text || "{}").trim());
      return res.json({
        name: clampString(parsedRaw?.name, 120),
        email: clampString(parsedRaw?.email, 160),
        phone: clampString(parsedRaw?.phone, 40),
        referralCode: clampString(parsedRaw?.referralCode, 60),
        balance: clampString(parsedRaw?.balance, 40),
      });
    } catch (error) {
      console.error("Error in parse-details-image endpoint:", error);
      return res.status(500).json({ error: "Failed to parse image details." });
    }
  }
);

// Create/Save Invoice (Admin only + strict allowlist + __admin_settings__ guard)
app.post("/api/invoices", requireCsrfProtection, requireAdminAuth, async (req, res) => {
  try {
    const sanitized = sanitizeInvoicePayload(req.body);
    if (!sanitized) {
      return res.status(400).json({ error: "Invalid invoice data or identifier." });
    }

    const invoiceId = sanitized.id;
    const dataToSave: Record<string, any> = {
      ...sanitized,
      createdAt: new Date().toISOString(),
    };

    let savedToSupabase = false;

    if (supabaseInitialized && supabase) {
      try {
        const candidatePayload: Record<string, any> = { ...dataToSave };
        let sbRes: any = null;
        for (let attempt = 0; attempt < 10; attempt++) {
          sbRes = await supabase.from("invoices").upsert(candidatePayload);
          if (!sbRes?.error) {
            break;
          }
          const errCode = sbRes.error?.code;
          const errMsg = String(sbRes.error?.message || "");
          if (errCode === "PGRST204" || errMsg.includes("Could not find the")) {
            const match = errMsg.match(/Could not find the '([^']+)' column/);
            const missingCol = match && match[1] ? match[1] : "";
            if (missingCol && missingCol in candidatePayload) {
              delete candidatePayload[missingCol];
              continue;
            }
            if ("regularAdmissionFee" in candidatePayload) {
              delete candidatePayload.regularAdmissionFee;
              continue;
            }
            if ("template" in candidatePayload) {
              delete candidatePayload.template;
              continue;
            }
            if ("avatarUrl" in candidatePayload) {
              delete candidatePayload.avatarUrl;
              continue;
            }
          }
          break;
        }

        if (sbRes?.error) {
          throw sbRes.error;
        }
        savedToSupabase = true;
      } catch (supabaseError) {
        console.error("Supabase save failed, falling back to memory:", supabaseError);
      }
    }

    memoryDb[invoiceId] = dataToSave;
    return res.json({ success: true, id: invoiceId, fallback: !savedToSupabase });
  } catch (error) {
    console.error("Error saving invoice:", error);
    return res.status(500).json({ error: "Failed to save invoice." });
  }
});

// Retrieve Invoice (Public verification endpoint; strictly blocks __admin_settings__)
app.get("/api/invoices/:id", async (req, res) => {
  try {
    const id = typeof req.params.id === "string" ? req.params.id.trim() : "";
    if (!SAFE_ID_RE.test(id)) {
      return res.status(400).json({ error: "Invalid invoice identifier." });
    }
    if (id === ADMIN_SETTINGS_ID) {
      return res.status(404).json({ error: "Invoice not found." });
    }

    if (supabaseInitialized && supabase) {
      try {
        const { data, error } = await supabase
          .from("invoices")
          .select("*")
          .eq("id", id)
          .maybeSingle();

        if (data && !error) {
          const cached = memoryDb[id];
          const merged = cached
            ? {
                ...data,
                template: data.template || cached.template,
                regularAdmissionFee: data.regularAdmissionFee || cached.regularAdmissionFee,
              }
            : data;
          const clean = sanitizeInvoicePayload(merged, id);
          if (clean) {
            return res.json(clean);
          }
        }
      } catch (supabaseError) {
        console.error("Supabase retrieve failed, falling back to memory:", supabaseError);
      }
    }

    if (memoryDb[id]) {
      const clean = sanitizeInvoicePayload(memoryDb[id], id);
      if (clean) {
        return res.json(clean);
      }
    }

    return res.status(404).json({ error: "Invoice not found." });
  } catch (error) {
    console.error("Error retrieving invoice:", error);
    return res.status(500).json({ error: "Failed to retrieve invoice." });
  }
});

// Admin Settings (Authenticated only; never exposes adminPinHash)
app.get("/api/admin-settings", requireAdminAuth, async (req, res) => {
  try {
    const stored = await readStoredAdminSettings();
    return res.json(stripPrivateSettings(stored));
  } catch (err) {
    console.error("Failed reading admin settings:", err);
    return res.status(500).json({ error: "Could not load admin settings." });
  }
});

app.post("/api/admin-settings", requireCsrfProtection, requireAdminAuth, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return res.status(400).json({ error: "Invalid admin settings payload." });
    }

    const existing = await readStoredAdminSettings();
    const cleaned = normalizeStoredSettings({
      tlList: payload.tlList,
      trList: payload.trList,
      selectedTl: payload.selectedTl,
      selectedTr: payload.selectedTr,
      logoUrl: payload.logoUrl,
      hasLogo: Boolean(payload.logoUrl && isSafeImageSrc(payload.logoUrl)),
      invoiceTemplate: payload.invoiceTemplate === "formal" ? "formal" : "classic",
      regularAdmissionFee:
        payload.regularAdmissionFee !== undefined
          ? clampString(payload.regularAdmissionFee, 40)
          : existing?.regularAdmissionFee || "",
      demoPurgedV2: true,
      updatedAt:
        typeof payload.updatedAt === "number" && Number.isFinite(payload.updatedAt)
          ? payload.updatedAt
          : Date.now(),
      // Strictly preserve server-side adminPinHash & adminSessionHashes; never accept from client
      adminPinHash: existing?.adminPinHash,
      adminSessionHashes: existing?.adminSessionHashes,
    });

    await writeStoredAdminSettings(cleaned);
    return res.json({ success: true });
  } catch (err) {
    console.error("Failed saving admin settings:", err);
    return res.status(500).json({ error: "Could not save admin settings." });
  }
});

// Clear Database Endpoint (Admin only; strictly preserves __admin_settings__)
app.post("/api/clear-database", requireCsrfProtection, requireAdminAuth, async (req, res) => {
  try {
    let clearedSupabaseCount = 0;
    if (supabaseInitialized && supabase) {
      try {
        const { error } = await supabase
          .from("invoices")
          .delete()
          .neq("id", "0")
          .neq("id", ADMIN_SETTINGS_ID);

        if (error) {
          throw error;
        }
        clearedSupabaseCount = 1;
      } catch (supabaseError) {
        console.error("Supabase clear failed:", supabaseError);
        return res.status(500).json({ error: "Failed to clear database." });
      }
    }

    const memoryKeys = Object.keys(memoryDb).filter((k) => k !== ADMIN_SETTINGS_ID);
    memoryKeys.forEach((key) => {
      delete memoryDb[key];
    });

    return res.json({
      success: true,
      message: "Database cleared successfully.",
      clearedSupabaseCount,
      clearedMemoryCount: memoryKeys.length,
    });
  } catch (error) {
    console.error("Error clearing database:", error);
    return res.status(500).json({ error: "Failed to clear database." });
  }
});

// --- VITE DEV SERVER / PRODUCTION SERVING ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Mounted Vite development middleware.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving production build from dist.");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
