import React, { useState, useEffect, useRef } from "react";
import { InvoiceData, InvoiceTemplate } from "./types";
import { AdminPanel } from "./components/AdminPanel";
import { InvoicePreview } from "./components/InvoicePreview";
import { PaymentMethodLogo, getCurrencySymbol, formatCurrencyAmount } from "./components/BrandLogos";
import { PinLockScreen } from "./components/PinLockScreen";
import { getTodayFormattedDate } from "./utils/dateUtils";
import {
  ADMIN_SETTINGS_RECORD_ID,
  getInitialAdminSettingsSync,
  hydratePermanentAdminSettings,
  savePermanentAdminSettings,
} from "./utils/adminStorage";
import {
  buildCleanInvoiceId,
  buildShareUrl,
  isJsonResponse,
  sanitizeImageSrc,
  sanitizeInvoiceId,
  sanitizeInvoiceRecord,
  secureApiFetch,
} from "./utils/security";
import {
  getStaticAuthStatus,
  isStaticSessionUnlocked,
  setStaticSessionUnlocked,
} from "./utils/pinAuth";
import {
  ShieldCheck,
  Download,
  CheckCircle,
  RefreshCw,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  ArrowLeft,
  Trash2,
  Eye,
  FileText,
  LogOut,
} from "lucide-react";
import { toBlob, toPng } from "html-to-image";
import { supabase } from "./lib/supabase";

const DEFAULT_INVOICE_DATA: InvoiceData = {
  id: "",
  name: "Minhaz Ahmed",
  email: "minhaz960@gmail.com",
  phone: "01863091123",
  referralCode: "4845156",
  teamCode: "336251",
  teamLeader: "",
  teamTrainer: "",
  cashback: "300",
  amountPaid: "599",
  paymentMethod: "Bkash",
  companyName: "Unity Earning",
  companyWebsite: "www.unityearning.com",
  transactionId: "DG7K4M9P2X",
  date: getTodayFormattedDate(),
};

const INVOICE_BASE_WIDTH = 680;

const ScaleWrapper = ({
  children,
  maxWidth = 440,
  explicitScale,
}: {
  children: React.ReactNode;
  maxWidth?: number;
  explicitScale?: number;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [autoScale, setAutoScale] = useState(0.58);
  const [docHeight, setDocHeight] = useState(980);

  useEffect(() => {
    if (explicitScale !== undefined) return;
    const handleResize = () => {
      if (containerRef.current) {
        const parentWidth = containerRef.current.parentElement?.clientWidth || maxWidth;
        const availableWidth = Math.min(parentWidth - 8, maxWidth);
        setAutoScale(availableWidth / INVOICE_BASE_WIDTH);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [maxWidth, explicitScale]);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const updateHeight = () => {
      if (el.offsetHeight > 0) {
        setDocHeight(el.offsetHeight);
      }
    };
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children]);

  const activeScale = explicitScale !== undefined ? explicitScale : autoScale;

  return (
    <div ref={containerRef} className="w-full flex justify-center items-center">
      <div
        style={{
          width: `${INVOICE_BASE_WIDTH * activeScale}px`,
          height: `${docHeight * activeScale}px`,
          overflow: "hidden",
          position: "relative",
        }}
        className="flex-shrink-0 transition-all duration-200 bg-white shadow-[0_14px_38px_rgba(14,41,84,0.12)] ring-1 ring-slate-200"
      >
        <div
          ref={innerRef}
          style={{
            transform: `scale(${activeScale})`,
            transformOrigin: "top left",
            width: `${INVOICE_BASE_WIDTH}px`,
            position: "absolute",
            top: 0,
            left: 0,
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

async function copyTextSafely(text: string) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error("Clipboard API unavailable");
    }
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  }
}

export default function App() {
  const [invoiceData, setInvoiceData] = useState<InvoiceData>(() => {
    const initialSettings = getInitialAdminSettingsSync();
    let savedPaymentMethod: string = "";
    let savedAmountPaid: string = "";
    try {
      savedPaymentMethod = localStorage.getItem("last_selected_payment_method") || "";
      savedAmountPaid = localStorage.getItem("last_selected_amount_paid") || "";
    } catch (e) {
      console.error(e);
    }
    return {
      ...DEFAULT_INVOICE_DATA,
      amountPaid: savedAmountPaid || DEFAULT_INVOICE_DATA.amountPaid || "599",
      paymentMethod:
        (savedPaymentMethod as InvoiceData["paymentMethod"]) ||
        DEFAULT_INVOICE_DATA.paymentMethod ||
        "Bkash",
      teamTrainer: initialSettings.selectedTr || "",
      teamLeader: initialSettings.selectedTl || "",
      date: getTodayFormattedDate(),
      logoUrl: initialSettings.logoUrl || "",
      regularAdmissionFee: initialSettings.regularAdmissionFee || "",
    };
  });
  const [isUnlocked, setIsUnlocked] = useState<boolean>(false);
  const [isAuthChecking, setIsAuthChecking] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      return !new URLSearchParams(window.location.search).get("id");
    }
    return true;
  });
  const [needsPinSetup, setNeedsPinSetup] = useState<boolean>(false);
  const [isStaticHosting, setIsStaticHosting] = useState<boolean>(false);
  const [invoiceTemplate, setInvoiceTemplate] = useState<InvoiceTemplate>(() => {
    try {
      const saved = localStorage.getItem("last_selected_invoice_template");
      if (saved === "formal" || saved === "classic") return saved;
    } catch {
      // ignore
    }
    return getInitialAdminSettingsSync().invoiceTemplate === "formal" ? "formal" : "classic";
  });
  const [sharedTemplateParam] = useState<InvoiceTemplate | null>(() => {
    if (typeof window !== "undefined") {
      const tpl = new URLSearchParams(window.location.search).get("tpl");
      if (tpl === "formal" || tpl === "classic") return tpl;
    }
    return null;
  });
  const [sharedAdmissionFeeParam] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const af = (new URLSearchParams(window.location.search).get("af") || "").trim();
      if (/^\d{1,7}(\.\d{1,2})?$/.test(af) && Number(af) > 0) return af;
    }
    return "";
  });
  const [isSaving, setIsSaving] = useState(false);
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [verificationId, setVerificationId] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("id");
    }
    return null;
  });
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLinkOnly, setCopiedLinkOnly] = useState(false);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");

  const handleTemplateChange = (nextTemplate: InvoiceTemplate) => {
    setInvoiceTemplate(nextTemplate);
    try {
      localStorage.setItem("last_selected_invoice_template", nextTemplate);
    } catch (e) {
      console.error(e);
    }
    setInvoiceData((prev) => ({ ...prev, template: nextTemplate }));
    void savePermanentAdminSettings({ invoiceTemplate: nextTemplate });
  };

  const handleUnlock = (usedStaticMode = false) => {
    try {
      localStorage.removeItem("admin_pin_unlocked");
    } catch {
      // ignore
    }
    if (usedStaticMode) {
      setIsStaticHosting(true);
      setStaticSessionUnlocked(true);
    }
    setNeedsPinSetup(false);
    setIsUnlocked(true);
  };

  const handleLogout = async () => {
    try {
      localStorage.removeItem("admin_pin_unlocked");
    } catch {
      // ignore
    }
    setStaticSessionUnlocked(false);
    if (!isStaticHosting) {
      try {
        await secureApiFetch("/api/auth/logout", { method: "POST" });
      } catch {
        // ignore network errors on static hosting
      }
    }
    setGeneratedId(null);
    setShowClearConfirm(false);
    setIsUnlocked(false);
  };

  // Verify server-side session cookie (or static Supabase PBKDF2 mode on Vercel) for Admin Studio
  useEffect(() => {
    if (verificationId) {
      setIsAuthChecking(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/status", { credentials: "include" });
        if (res.ok && isJsonResponse(res)) {
          const data = await res.json();
          if (!active) return;
          setIsStaticHosting(false);
          setStaticSessionUnlocked(false);
          setNeedsPinSetup(Boolean(data?.needsSetup));
          setIsUnlocked(Boolean(data?.authenticated));
          return;
        }
      } catch {
        // Fall through to static hosting detection
      }

      // Static hosting fallback (e.g., Vercel SPA rewrite returns index.html instead of JSON)
      if (!active) return;
      setIsStaticHosting(true);
      try {
        const status = await getStaticAuthStatus();
        if (!active) return;
        setNeedsPinSetup(status.needsSetup);
        setIsUnlocked(!status.needsSetup && isStaticSessionUnlocked());
      } catch {
        if (active) setIsUnlocked(false);
      } finally {
        if (active) setIsAuthChecking(false);
      }
    })().finally(() => {
      if (active) setIsAuthChecking(false);
    });
    return () => {
      active = false;
    };
  }, [verificationId]);

  // Verification lookup states
  const [verifiedData, setVerifiedData] = useState<InvoiceData | null>(null);
  const [isLookupLoading, setIsLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [showFullGraphicReceipt, setShowFullGraphicReceipt] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [phoneScale, setPhoneScale] = useState<number>(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 0.46 : 0.62
  );

  // Custom dialogs/notifications
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  const showToast = (message: string, type: "success" | "error" | "info" = "success") => {
    setToast({ message, type });
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleClearDatabase = async () => {
    setShowClearConfirm(false);
    setIsClearing(true);
    try {
      let backendHandled = false;
      try {
        const apiRes = await secureApiFetch("/api/clear-database", {
          method: "POST",
        });
        if (apiRes.status === 401 || apiRes.status === 403) {
          setIsUnlocked(false);
          showToast("সেশন শেষ হয়ে গেছে, আবার পিন দিয়ে লগইন করুন", "error");
          return;
        }
        if (apiRes.ok && isJsonResponse(apiRes)) {
          backendHandled = true;
        }
      } catch (apiErr) {
        console.warn("Backend API clear warning (normal on static Vercel):", apiErr);
      }

      if (!backendHandled) {
        try {
          await supabase
            .from("invoices")
            .delete()
            .neq("id", "0")
            .neq("id", ADMIN_SETTINGS_RECORD_ID);
        } catch (sbClearErr) {
          console.warn("Direct Supabase clear warning:", sbClearErr);
        }
      }

      showToast("ডাটাবেজ ক্লিয়ার হয়েছে (লোগো ও TL/TR সেভ আছে)", "success");
      setInvoiceData((prev) => {
        let savedAmount = "";
        try {
          savedAmount = localStorage.getItem("last_selected_amount_paid") || "";
        } catch {
          savedAmount = "";
        }
        return {
          ...DEFAULT_INVOICE_DATA,
          amountPaid: savedAmount || prev.amountPaid || DEFAULT_INVOICE_DATA.amountPaid,
          paymentMethod: prev.paymentMethod || DEFAULT_INVOICE_DATA.paymentMethod,
          teamTrainer: prev.teamTrainer || "",
          teamLeader: prev.teamLeader || "",
          logoUrl: prev.logoUrl || "",
          template: invoiceTemplate,
          companyName: prev.companyName || DEFAULT_INVOICE_DATA.companyName,
          companyWebsite: prev.companyWebsite || DEFAULT_INVOICE_DATA.companyWebsite,
          date: getTodayFormattedDate(),
        };
      });
      setGeneratedId(null);
    } catch (err) {
      console.error(err);
      showToast("ডাটাবেজ ক্লিয়ার করতে ত্রুটি হয়েছে!", "error");
    } finally {
      setIsClearing(false);
    }
  };

  useEffect(() => {
    if (verificationId || !isUnlocked) {
      return;
    }
    let mounted = true;
    hydratePermanentAdminSettings().then((persisted) => {
      if (!mounted) return;
      const nextTpl: InvoiceTemplate = persisted.invoiceTemplate === "formal" ? "formal" : "classic";
      setInvoiceTemplate(nextTpl);
      setInvoiceData((prev) => ({
        ...prev,
        logoUrl: sanitizeImageSrc(persisted.logoUrl),
        teamLeader: persisted.selectedTl || "",
        teamTrainer: persisted.selectedTr || "",
        template: nextTpl,
        regularAdmissionFee: persisted.regularAdmissionFee || "",
      }));
    });
    return () => {
      mounted = false;
    };
  }, [isUnlocked, verificationId]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const searchParams = new URLSearchParams(window.location.search);
      const id = searchParams.get("id");
      if (id) {
        setVerificationId(id);
        fetchVerifiedInvoice(id);
      }
    }
  }, []);

  const fetchVerifiedInvoice = async (id: string) => {
    setIsLookupLoading(true);
    setLookupError(null);
    try {
      if (id.startsWith("data_")) {
        try {
          const decodedStr = decodeURIComponent(atob(id.slice(5)));
          const parsed = JSON.parse(decodedStr);
          const clean = sanitizeInvoiceRecord(parsed);
          if (!clean) {
            throw new Error("Invalid record");
          }
          setVerifiedData(clean);
          setIsLookupLoading(false);
          return;
        } catch {
          throw new Error("ভুল বা ইনভ্যালিড লিংক ডাটা!");
        }
      }

      const safeId = sanitizeInvoiceId(id);
      if (!safeId) {
        throw new Error("ভুল বা ইনভ্যালিড ভেরিফিকেশন আইডি!");
      }

      try {
        const { data, error } = await supabase
          .from("invoices")
          .select("*")
          .eq("id", safeId)
          .maybeSingle();

        if (data && !error) {
          const clean = sanitizeInvoiceRecord(data);
          if (clean) {
            setVerifiedData(clean);
            setIsLookupLoading(false);
            return;
          }
        }
      } catch (sbError) {
        console.warn("Direct Supabase fetch error, trying backend fallback:", sbError);
      }

      try {
        const response = await fetch(`/api/invoices/${encodeURIComponent(safeId)}`);
        if (response.ok && isJsonResponse(response)) {
          const data = await response.json();
          const clean = sanitizeInvoiceRecord(data);
          if (clean) {
            setVerifiedData(clean);
            setIsLookupLoading(false);
            return;
          }
        }
      } catch (backendError) {
        console.warn("Backend fetch failed (normal on static Vercel):", backendError);
      }

      throw new Error("ভেরিফিকেশন আইডি পাওয়া যায়নি অথবা ডাটাবেজে রেকর্ডটি নেই!");
    } catch (err) {
      console.error("Lookup error:", err);
      const message =
        err instanceof Error ? err.message : "ভেরিফিকেশন ডাটা ফেচ করতে সমস্যা হয়েছে!";
      setLookupError(message);
    } finally {
      setIsLookupLoading(false);
    }
  };

  const handleSaveInvoice = async (): Promise<string> => {
    setIsSaving(true);
    try {
      const uniqueId = buildCleanInvoiceId(invoiceData.referralCode);

      const updatedData: InvoiceData & { createdAt: string } = {
        ...invoiceData,
        id: uniqueId,
        logoUrl: sanitizeImageSrc(invoiceData.logoUrl),
        template: invoiceTemplate,
        date: invoiceData.date || getTodayFormattedDate(),
        createdAt: new Date().toISOString(),
      };

      let persistedToDb = false;
      try {
        const apiRes = await secureApiFetch("/api/invoices", {
          method: "POST",
          body: JSON.stringify(updatedData),
        });
        if (apiRes.status === 401 || apiRes.status === 403) {
          setIsUnlocked(false);
          setIsSaving(false);
          showToast("সেশন শেষ হয়ে গেছে, আবার পিন দিয়ে লগইন করুন", "error");
          return "";
        }
        if (apiRes.ok && isJsonResponse(apiRes)) {
          const apiJson = await apiRes.json().catch(() => null);
          if (apiJson && apiJson.fallback === false) {
            persistedToDb = true;
          }
        }
      } catch (apiError) {
        console.warn("Backend API not reachable (normal on static Vercel):", apiError);
      }

      if (!persistedToDb) {
        try {
          const candidatePayload: Record<string, unknown> = { ...updatedData };
          let sbRes: { error: { code?: string; message?: string } | null } | null = null;
          for (let attempt = 0; attempt < 10; attempt++) {
            sbRes = await supabase.from("invoices").upsert(candidatePayload);
            if (!sbRes?.error) {
              persistedToDb = true;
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
          if (!persistedToDb && sbRes?.error) {
            console.error("Direct Supabase save failed:", sbRes.error);
          }
        } catch (sbError) {
          console.warn("Direct Supabase save error:", sbError);
        }
      }

      if (!persistedToDb) {
        setIsSaving(false);
        showToast("ডাটাবেজে সেভ হয়নি! ইন্টারনেট চেক করে আবার চেষ্টা করুন।", "error");
        return "";
      }

      setGeneratedId(uniqueId);
      setInvoiceData(updatedData);
      setIsSaving(false);
      showToast("ইনভয়েস সেভ হয়েছে ও শেয়ার লিঙ্ক তৈরি হয়েছে", "success");
      return uniqueId;
    } catch (err) {
      console.warn("Save issue:", err);
      setIsSaving(false);
      showToast("ইনভয়েস সেভ করতে সমস্যা হয়েছে, আবার চেষ্টা করুন।", "error");
      return "";
    }
  };

  const [downloading, setDownloading] = useState(false);

  const handleDownloadHD = async (fileName: string = "invoice") => {
    const element =
      document.getElementById("invoice-export-capture") ||
      document.getElementById("invoice-capture-area");
    if (!element) {
      showToast("ইনভয়েস প্রিভিউ খুঁজে পাওয়া যায়নি", "error");
      return;
    }

    setDownloading(true);
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1200)),
        ]);
      }

      const images = Array.from(element.querySelectorAll("img"));
      await Promise.all(
        images.map(async (img) => {
          if (img.complete && img.naturalWidth > 0) return;
          await Promise.race([
            new Promise<void>((resolve) => {
              img.addEventListener("load", () => resolve(), { once: true });
              img.addEventListener("error", () => resolve(), { once: true });
            }),
            new Promise<void>((resolve) => setTimeout(resolve, 1500)),
          ]);
        })
      );

      const width = element.offsetWidth || INVOICE_BASE_WIDTH;
      const height = element.offsetHeight || element.scrollHeight || 920;
      const exportScale = 3;

      const baseOptions = {
        quality: 1.0,
        pixelRatio: exportScale,
        cacheBust: false,
        backgroundColor: "#ffffff",
        width,
        height,
        style: {
          transform: "none",
          transformOrigin: "top left",
          borderRadius: "0px",
          margin: "0",
        },
      };

      let blob: Blob | null = null;
      try {
        blob = await toBlob(element, baseOptions);
      } catch (firstErr) {
        console.warn("Primary toBlob failed, retrying with skipFonts:", firstErr);
      }

      if (!blob) {
        try {
          blob = await toBlob(element, { ...baseOptions, skipFonts: true });
        } catch (secondErr) {
          console.warn("skipFonts toBlob failed, trying toPng fallback:", secondErr);
        }
      }

      if (!blob) {
        const dataUrl = await toPng(element, { ...baseOptions, skipFonts: true });
        const parts = dataUrl.split(",");
        const byteString = atob(parts[1] || "");
        const mimeMatch = parts[0]?.match(/:(.*?);/);
        const mimeType = mimeMatch ? mimeMatch[1] : "image/png";
        const buffer = new Uint8Array(byteString.length);
        for (let i = 0; i < byteString.length; i++) {
          buffer[i] = byteString.charCodeAt(i);
        }
        blob = new Blob([buffer], { type: mimeType });
      }

      const safeName =
        (fileName || "unity_earning")
          .trim()
          .replace(/[^a-zA-Z0-9\u0980-\u09FF_-]+/g, "_")
          .replace(/^_+|_+$/g, "") || "unity_earning";

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.style.display = "none";
      link.download = `${safeName}_receipt.png`;
      link.href = blobUrl;
      document.body.appendChild(link);
      link.click();

      setTimeout(() => {
        if (link.parentNode) {
          link.parentNode.removeChild(link);
        }
        URL.revokeObjectURL(blobUrl);
      }, 5000);

      showToast("HD PNG ডাউনলোড হয়েছে", "success");
    } catch (err) {
      console.error("Failed to generate download image", err);
      showToast("PNG ডাউনলোড করা যায়নি, আবার চেষ্টা করুন", "error");
    } finally {
      setDownloading(false);
    }
  };

  const toastNode = toast ? (
    <div className="fixed bottom-5 right-5 z-[1002] animate-slide-in flex items-center gap-3 bg-white border border-slate-200 px-4 py-3 rounded-xl shadow-lg max-w-sm text-slate-900">
      {toast.type === "success" ? (
        <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
      ) : (
        <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
      )}
      <span className="text-xs font-semibold leading-snug">{toast.message}</span>
    </div>
  ) : null;

  // --- RENDER 1: OFFICIAL VERIFICATION PORTAL VIEW (?id=...) ---
  if (verificationId) {
    const cleanLeaderName =
      !verifiedData?.teamLeader || verifiedData.teamLeader === "N/A"
        ? null
        : verifiedData.teamLeader.trim().replace(/^tl\s+/i, "");

    const cleanTrainerName =
      !verifiedData?.teamTrainer || verifiedData.teamTrainer === "N/A"
        ? null
        : verifiedData.teamTrainer.trim().replace(/^tr\s+/i, "");

    const activeSharedTemplate: InvoiceTemplate =
      sharedTemplateParam ||
      (verifiedData?.template === "formal" ? "formal" : "classic");

    const safeVerifiedLogoUrl = sanitizeImageSrc(verifiedData?.logoUrl);

    return (
      <div className="min-h-screen bg-[#F6F8FB] text-slate-900 font-sans flex flex-col">
        {/* Compact Top Bar */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              {safeVerifiedLogoUrl ? (
                <img
                  src={safeVerifiedLogoUrl}
                  alt={verifiedData?.companyName || "Unity Earning"}
                  className="w-8 h-8 rounded-full object-contain border border-slate-200 bg-white shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#0E2954] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              )}
              <span className="font-bold text-sm sm:text-base text-slate-900 truncate whitespace-nowrap">
                {verifiedData?.companyName || "Unity Earning"}
              </span>
            </div>

            <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
              Account Verification
            </span>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col items-center">
          {/* Loading State */}
          {isLookupLoading && (
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-3 text-center my-10">
              <RefreshCw className="w-7 h-7 text-[#0E2954] animate-spin" />
              <div>
                <h2 className="font-bold text-base text-slate-900">তথ্য যাচাই করা হচ্ছে</h2>
                <p className="text-xs text-slate-500 mt-1">অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন।</p>
              </div>
            </div>
          )}

          {/* Error State */}
          {lookupError && (
            <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-4 text-center my-10">
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="font-bold text-base text-slate-900">রেকর্ডটি পাওয়া যায়নি</h2>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{lookupError}</p>
              </div>
              <a
                href="/"
                className="min-h-[40px] inline-flex items-center justify-center bg-[#0E2954] hover:bg-[#0B2042] text-white font-semibold py-2 px-5 rounded-xl text-xs transition whitespace-nowrap"
              >
                মূল পাতায় ফিরে যান
              </a>
            </div>
          )}

          {/* Verified Account Sheet / Selected Invoice Design */}
          {verifiedData && !isLookupLoading && (
            <div className="w-full flex flex-col items-center gap-5 max-w-3xl">
              {/* Top Action Bar on Shared Verification Link */}
              <div className="w-full flex flex-wrap items-center justify-between gap-2.5 bg-white border border-slate-200 rounded-2xl px-4 py-3">
                <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-700">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>অ্যাকাউন্ট ভেরিফায়েড ও সক্রিয়</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFullGraphicReceipt(!showFullGraphicReceipt)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {showFullGraphicReceipt ? "সংক্ষিপ্ত তথ্য দেখুন" : "ইনভয়েস ডিজাইন দেখুন"}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDownloadHD(verifiedData.name || "unity_earning")}
                    disabled={downloading}
                    className="min-h-[36px] inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {downloading ? "তৈরি হচ্ছে..." : "ডাউনলোড PNG"}
                  </button>
                </div>
              </div>

              {showFullGraphicReceipt ? (
                <div className="w-full flex flex-col items-center gap-3 animate-fade-in">
                  <div className="w-full bg-slate-200/60 border border-slate-200 rounded-2xl p-3 sm:p-6 flex flex-col items-center overflow-x-auto">
                    <ScaleWrapper maxWidth={560}>
                      <InvoicePreview
                        data={{
                          ...verifiedData,
                          regularAdmissionFee:
                            verifiedData.regularAdmissionFee || sharedAdmissionFeeParam || "",
                        }}
                        template={activeSharedTemplate}
                        verificationUrl={typeof window !== "undefined" ? window.location.href : ""}
                        isSharedPage={true}
                      />
                    </ScaleWrapper>
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-200">
                {/* 1. Verified Banner Strip */}
                <div className="px-5 py-4 bg-[#F3FBF7] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-emerald-600 flex items-center justify-center text-white shrink-0">
                      <Check className="w-5 h-5 stroke-[2.75]" />
                    </div>
                    <div className="min-w-0">
                      <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                        অ্যাকাউন্ট ভেরিফায়েড ও সক্রিয়
                      </h1>
                      <p className="text-xs text-slate-600 mt-0.5 truncate">
                        অফিসিয়াল অ্যাক্টিভ মেম্বার রেকর্ড
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 tracking-wide uppercase whitespace-nowrap shrink-0">
                    <CheckCircle className="w-3.5 h-3.5" />
                    ACTIVE
                  </span>
                </div>

                {/* 2. Company Brand & Date Row */}
                <div className="px-5 py-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {safeVerifiedLogoUrl ? (
                      <img
                        src={safeVerifiedLogoUrl}
                        alt={verifiedData.companyName}
                        className="w-11 h-11 rounded-full object-contain border border-slate-200 bg-white p-0.5 shrink-0"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-xl bg-[#0E2954] text-white flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900 leading-tight truncate">
                        {verifiedData.companyName}
                      </h2>
                      <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">
                        E-Learning Platform
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[11px] font-medium text-slate-500 block leading-none">
                      তারিখ
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums mt-1 block whitespace-nowrap">
                      {verifiedData.date}
                    </span>
                  </div>
                </div>

                {/* 3. Financial & Payment 3-Column Strip */}
                <div className="grid grid-cols-3 divide-x divide-slate-200">
                  <div className="px-3 sm:px-5 py-3.5 flex flex-col justify-center">
                    <span className="text-[11px] font-medium text-slate-500 leading-none">
                      মোট পেমেন্ট
                    </span>
                    <span className="inline-flex items-baseline gap-[1px] text-base sm:text-lg font-bold text-[#0E2954] tabular-nums mt-1.5 leading-none">
                      <span className="font-['Noto_Sans_Bengali','Plus_Jakarta_Sans',sans-serif] font-medium">
                        {getCurrencySymbol(verifiedData.paymentMethod)}
                      </span>
                      <span>{formatCurrencyAmount(verifiedData.amountPaid)}</span>
                    </span>
                  </div>

                  <div className="px-3 sm:px-5 py-3.5 flex flex-col justify-center">
                    <span className="text-[11px] font-medium text-slate-500 leading-none">
                      ক্যাশব্যাক
                    </span>
                    <span className="inline-flex items-baseline gap-[1px] text-base sm:text-lg font-bold text-emerald-700 tabular-nums mt-1.5 leading-none">
                      <span className="font-['Noto_Sans_Bengali','Plus_Jakarta_Sans',sans-serif] font-medium">
                        {getCurrencySymbol(verifiedData.paymentMethod)}
                      </span>
                      <span>{formatCurrencyAmount(verifiedData.cashback)}</span>
                    </span>
                  </div>

                  <div className="px-3 sm:px-5 py-3.5 flex flex-col justify-center min-w-0">
                    <span className="text-[11px] font-medium text-slate-500 leading-none">
                      পেমেন্ট মেথড
                    </span>
                    <div className="mt-1.5 flex items-center min-w-0">
                      <PaymentMethodLogo method={verifiedData.paymentMethod} className="h-5" />
                    </div>
                  </div>
                </div>

                {/* 4. Structured Account Ledger */}
                <div className="divide-y divide-slate-100">
                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      শিক্ষার্থীর নাম
                    </span>
                    <span className="text-sm font-bold text-slate-900 text-right truncate">
                      {verifiedData.name || "-"}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      ইমেইল (Email)
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 text-right break-all">
                      {verifiedData.email || "-"}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      ফোন নাম্বার
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-slate-900 tabular-nums text-right whitespace-nowrap">
                      {verifiedData.phone || "-"}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      স্টুডেন্ট আইডি
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-bold text-[#0E2954] tabular-nums text-right whitespace-nowrap">
                      {verifiedData.referralCode || "-"}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      টিম কোড
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-bold text-slate-900 tabular-nums text-right whitespace-nowrap">
                      {verifiedData.teamCode || "-"}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      টিম লিডার
                    </span>
                    {cleanLeaderName ? (
                      <span className="text-xs sm:text-sm font-bold text-slate-900 text-right truncate">
                        <span className="uppercase mr-1.5">TL</span>
                        {cleanLeaderName}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">N/A</span>
                    )}
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      টিম ট্রেনার
                    </span>
                    {cleanTrainerName ? (
                      <span className="text-xs sm:text-sm font-bold text-slate-900 text-right truncate">
                        <span className="uppercase mr-1.5">TR</span>
                        {cleanTrainerName}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-slate-400">N/A</span>
                    )}
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      ট্রানজেকশন আইডি
                    </span>
                    <span className="text-xs sm:text-sm font-mono font-semibold uppercase text-slate-800 tabular-nums tracking-[0.03em] text-right whitespace-nowrap">
                      {(verifiedData.transactionId || "").trim().replace(/^#+/, "")}
                    </span>
                  </div>

                  <div className="px-5 py-3 flex items-center justify-between gap-4">
                    <span className="text-xs font-medium text-slate-500 shrink-0">
                      ভেরিফিকেশন আইডি
                    </span>
                    <span className="text-xs font-mono font-semibold text-slate-600 tabular-nums text-right truncate max-w-[200px]">
                      {verifiedData.id}
                    </span>
                  </div>
                </div>

                {/* 5. Footer Confirmation & Graphical Receipt Toggle */}
                <div className="px-5 py-4 bg-slate-50/70 flex flex-col gap-3">
                  <p className="text-xs font-medium text-slate-600 leading-relaxed text-center">
                    {verifiedData.companyName} ই-লার্নিং প্ল্যাটফর্মে আপনাকে স্বাগতম। আপনার অ্যাকাউন্টটি সফলভাবে সক্রিয় করা হয়েছে।
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowFullGraphicReceipt(true)}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 bg-[#0E2954] hover:bg-[#0B2042] text-white px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-4 h-4" />
                    অফিসিয়াল ইনভয়েস ডিজাইন দেখুন
                  </button>
                </div>
              </div>
              )}

              {/* Offscreen unscaled capture node so verification page PNG download works cleanly */}
              <div
                className="fixed -left-[9999px] top-0 pointer-events-none select-none z-[-1]"
                aria-hidden="true"
              >
                <InvoicePreview
                  captureId="invoice-export-capture"
                  data={{
                    ...verifiedData,
                    regularAdmissionFee:
                      verifiedData.regularAdmissionFee || sharedAdmissionFeeParam || "",
                  }}
                  template={activeSharedTemplate}
                  verificationUrl={typeof window !== "undefined" ? window.location.href : ""}
                  isSharedPage={true}
                />
              </div>
            </div>
          )}
        </main>

        <footer className="py-5 text-center text-xs text-slate-400">
          {verifiedData?.companyName || "Unity Earning"} · Official Account Verification
        </footer>
        {toastNode}
      </div>
    );
  }

  // --- RENDER 2: PIN LOCK SCREEN (ADMIN STUDIO ONLY; SHARED ?id= LINKS BYPASS) ---
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 font-sans">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-slate-600">
          <RefreshCw className="w-4 h-4 text-[#0E2954] animate-spin" />
          <span>যাচাই করা হচ্ছে...</span>
        </div>
      </div>
    );
  }

  if (!isUnlocked) {
    return (
      <PinLockScreen
        onUnlock={handleUnlock}
        initialNeedsSetup={needsPinSetup}
        isStaticHosting={isStaticHosting}
      />
    );
  }

  // --- RENDER 3: ADMIN CREATOR STUDIO ---
  const shareUrl = generatedId
    ? buildShareUrl(generatedId, invoiceTemplate, invoiceData.regularAdmissionFee)
    : "";
  const companyLabel = (invoiceData.companyName || "Unity Earning").trim();
  const captionText = `🎉 অভিনন্দন! ${companyLabel} Platform-এ আপনার অ্যাকাউন্ট সফলভাবে অ্যাক্টিভ হয়েছে।\n\nবিস্তারিত দেখুন:\n${shareUrl}`;

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 font-sans pb-16">
      {/* Strict 3-Zone Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <a href="/" className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <div className="w-8 h-8 rounded-lg bg-[#0E2954] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-bold text-sm sm:text-base tracking-tight text-slate-900">
              Unity Invoice Studio
            </span>
          </a>

          {/* Zone 2: Mobile Switcher / Desktop Quick Nav */}
          <div className="flex items-center">
            <div className="flex lg:hidden items-center bg-slate-100 p-1 rounded-lg gap-1">
              <button
                type="button"
                onClick={() => setMobileTab("editor")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  mobileTab === "editor"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                এডিটর
              </button>
              <button
                type="button"
                onClick={() => setMobileTab("preview")}
                className={`px-3 py-1 rounded-md text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  mobileTab === "preview"
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-600"
                }`}
              >
                প্রিভিউ
              </button>
            </div>

            <nav className="hidden lg:flex items-center gap-6 text-xs font-medium text-slate-500">
              <span className="text-slate-900 font-semibold whitespace-nowrap shrink-0">
                রিসিট জেনারেটর
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap shrink-0">লাইভ ভেরিফিকেশন লিংক</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap shrink-0">HD PNG ডাউনলোড</span>
            </nav>
          </div>

          {/* Zone 3: Icon-Only Utility Actions (Clear Database + Logout) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowClearConfirm(true)}
              disabled={isClearing}
              title="ডাটাবেজ ক্লিয়ার"
              aria-label="ডাটাবেজ ক্লিয়ার"
              className="w-9 h-9 inline-flex items-center justify-center bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 rounded-lg text-slate-700 hover:text-red-700 transition disabled:opacity-50 cursor-pointer shrink-0"
            >
              {isClearing ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              title="লগ আউট"
              aria-label="লগ আউট"
              className="w-9 h-9 inline-flex items-center justify-center bg-white hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-700 hover:text-[#0E2954] transition cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 mt-6 sm:mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left: Form Editor */}
          <div className={`lg:col-span-5 ${mobileTab === "preview" ? "hidden lg:block" : "block"}`}>
            <AdminPanel
              initialData={invoiceData}
              onChange={setInvoiceData}
              onSave={handleSaveInvoice}
              isSaving={isSaving}
              generatedId={generatedId}
              onDownload={() => handleDownloadHD(invoiceData.name || "unity_earning")}
              isDownloading={downloading}
              invoiceTemplate={invoiceTemplate}
              onTemplateChange={handleTemplateChange}
            />
          </div>

          {/* Right: Live Document Preview Stage */}
          <div
            className={`lg:col-span-7 flex flex-col gap-4 lg:sticky lg:top-20 ${
              mobileTab === "editor" ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* Preview Controls Toolbar */}
            <div className="w-full bg-white border border-slate-200 p-4 rounded-2xl flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#0E2954]" />
                  <h2 className="text-sm font-bold text-slate-900">লাইভ ইনভয়েস প্রিভিউ</h2>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    · {Math.round(phoneScale * 100)}%
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="inline-flex bg-slate-100 p-1 rounded-lg gap-1">
                    <button
                      type="button"
                      onClick={() => handleTemplateChange("classic")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        invoiceTemplate === "classic"
                          ? "bg-[#0E2954] text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      ক্লাসিক
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTemplateChange("formal")}
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                        invoiceTemplate === "formal"
                          ? "bg-[#0E2954] text-white shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      ফরমাল
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDownloadHD(invoiceData.name || "unity_earning")}
                    disabled={downloading}
                    className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {downloading ? "তৈরি হচ্ছে..." : "PNG ডাউনলোড"}
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2.5 flex-1">
                  <span className="text-xs text-slate-500 shrink-0">ছোট</span>
                  <input
                    type="range"
                    min="0.35"
                    max="0.90"
                    step="0.01"
                    value={phoneScale}
                    onChange={(e) => setPhoneScale(parseFloat(e.target.value))}
                    className="flex-1 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#0E2954]"
                    aria-label="Preview zoom"
                  />
                  <span className="text-xs text-slate-500 shrink-0">বড়</span>
                </div>

                <div className="grid grid-cols-4 bg-slate-100 p-1 rounded-lg gap-1 shrink-0">
                  {[
                    { label: "45%", value: 0.45 },
                    { label: "55%", value: 0.55 },
                    { label: "65%", value: 0.65 },
                    { label: "80%", value: 0.8 },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setPhoneScale(preset.value)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums transition cursor-pointer whitespace-nowrap ${
                        Math.abs(phoneScale - preset.value) < 0.02
                          ? "bg-white text-slate-900 shadow-2xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Clean Document Mat */}
            <div className="w-full bg-slate-200/60 border border-slate-200 rounded-2xl p-4 sm:p-6 flex flex-col items-center justify-center overflow-x-auto">
              <ScaleWrapper explicitScale={phoneScale}>
                <InvoicePreview
                  data={{ ...invoiceData, template: invoiceTemplate }}
                  template={invoiceTemplate}
                />
              </ScaleWrapper>
            </div>
          </div>
        </div>
      </main>

      {/* Always-mounted unscaled capture node for reliable desktop & mobile HD PNG export */}
      <div
        className="fixed -left-[9999px] top-0 pointer-events-none select-none z-[-1]"
        aria-hidden="true"
      >
        <InvoicePreview
          captureId="invoice-export-capture"
          data={{ ...invoiceData, template: invoiceTemplate }}
          template={invoiceTemplate}
          verificationUrl={shareUrl || undefined}
        />
      </div>

      {/* GENERATED SHARE LINK & CAPTION MODAL */}
      {generatedId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[999] flex items-center justify-center overflow-y-auto p-4 md:p-8 animate-fade-in">
          <div className="w-full max-w-lg flex flex-col gap-4 my-auto">
            {/* Top Navigation Bar */}
            <div className="bg-white border border-slate-200 p-3 px-4 rounded-2xl flex items-center justify-between shadow-lg">
              <button
                type="button"
                onClick={() => setGeneratedId(null)}
                className="min-h-[40px] text-slate-700 hover:text-slate-900 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                ফিরে যান
              </button>

              <button
                type="button"
                onClick={() => handleDownloadHD(invoiceData.name || "unity_earning")}
                disabled={downloading}
                className="min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white py-2 px-4 rounded-xl text-xs font-bold transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {downloading ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    ডাউনলোড হচ্ছে...
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    ডাউনলোড PNG
                  </>
                )}
              </button>
            </div>

            {/* Shareable Link & Caption Card */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col gap-4 shadow-lg">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-900">ভেরিফিকেশন লিংক</span>
                  <span className="text-xs font-medium text-emerald-700">লিংক প্রস্তুত</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    className="flex-1 h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-mono text-slate-800 select-all outline-none"
                  />
                  <div className="flex gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await copyTextSafely(shareUrl);
                        setCopiedLinkOnly(true);
                        setTimeout(() => setCopiedLinkOnly(false), 2000);
                      }}
                      className="flex-1 sm:flex-none min-h-[40px] bg-slate-100 hover:bg-slate-200 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      {copiedLinkOnly ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedLinkOnly ? "কপি হয়েছে" : "লিঙ্ক কপি"}
                    </button>

                    <a
                      href={shareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 sm:flex-none min-h-[40px] border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 px-3.5 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      খুলুন
                    </a>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-900">সম্পূর্ণ শেয়ারযোগ্য ক্যাপশন</h3>
                  <span className="text-xs text-slate-500">ক্যাপশন ও লিংক একসাথে</span>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs sm:text-sm font-medium text-slate-800 whitespace-pre-wrap break-all leading-relaxed select-all">
                  {captionText}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await copyTextSafely(captionText);
                    setCopiedCaption(true);
                    setTimeout(() => setCopiedCaption(false), 2000);
                  }}
                  className="w-full min-h-[44px] bg-[#0E2954] hover:bg-[#0B2042] text-white py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  {copiedCaption ? (
                    <>
                      <CheckCircle className="w-4 h-4 text-emerald-300" />
                      সম্পূর্ণ ক্যাপশন কপি হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      সম্পূর্ণ ক্যাপশন কপি করুন
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLEAR DATABASE CONFIRMATION MODAL */}
      {showClearConfirm && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[1001] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-xl text-slate-900">
            <div className="flex flex-col items-center text-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
                <Trash2 className="w-6 h-6" />
              </div>

              <div>
                <h3 className="text-base font-bold text-slate-900">ডাটাবেজ ক্লিয়ার করবেন?</h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  ডাটাবেজের সংরক্ষিত ইনভয়েস তথ্য মুছে যাবে। আপনার সেভ করা লোগো ও TL/TR নাম সুরক্ষিত থাকবে।
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 w-full mt-1">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="min-h-[42px] py-2 px-4 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 transition cursor-pointer"
                >
                  বাতিল করুন
                </button>
                <button
                  type="button"
                  onClick={handleClearDatabase}
                  disabled={isClearing}
                  className="min-h-[42px] py-2 px-4 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-700 text-white transition disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {isClearing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      মুছা হচ্ছে...
                    </>
                  ) : (
                    "হ্যাঁ, ক্লিয়ার করুন"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CLEAN TOAST NOTIFICATION */}
      {toastNode}
    </div>
  );
}
