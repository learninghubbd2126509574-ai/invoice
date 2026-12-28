import React, { useState, useRef, useEffect } from "react";
import { InvoiceData, InvoiceTemplate } from "../types";
import { getTodayFormattedDate } from "../utils/dateUtils";
import {
  getInitialAdminSettingsSync,
  hydratePermanentAdminSettings,
  savePermanentAdminSettings,
  optimizeLogoImageToDataUrl,
} from "../utils/adminStorage";
import { buildShareUrl, sanitizeImageSrc } from "../utils/security";
import { getCurrencySymbol } from "./BrandLogos";
import {
  Upload,
  Check,
  Copy,
  Download,
  RefreshCw,
  Users,
  Plus,
  Trash2,
  Calendar,
  X,
  ExternalLink,
  ClipboardPaste,
} from "lucide-react";

interface AdminPanelProps {
  initialData: InvoiceData;
  onChange: React.Dispatch<React.SetStateAction<InvoiceData>>;
  onSave: () => Promise<string>;
  isSaving: boolean;
  generatedId: string | null;
  onDownload: () => void;
  isDownloading: boolean;
  invoiceTemplate: InvoiceTemplate;
  onTemplateChange: (template: InvoiceTemplate) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  initialData,
  onChange,
  onSave,
  isSaving,
  generatedId,
  onDownload,
  isDownloading,
  invoiceTemplate,
  onTemplateChange,
}) => {
  const [pasteText, setPasteText] = useState("");
  const [parseSuccess, setParseSuccess] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const pasteTextareaRef = useRef<HTMLTextAreaElement>(null);

  // TL & TR Management Modal State
  const [showTlTrModal, setShowTlTrModal] = useState(false);
  const [activeModalTab, setActiveModalTab] = useState<"tl" | "tr">("tl");
  const [newTlInput, setNewTlInput] = useState("");
  const [newTrInput, setNewTrInput] = useState("");
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [confirmClearType, setConfirmClearType] = useState<"tl" | "tr" | null>(null);

  const [tlList, setTlList] = useState<string[]>(() => getInitialAdminSettingsSync().tlList);
  const [trList, setTrList] = useState<string[]>(() => getInitialAdminSettingsSync().trList);
  const [admissionFeeInput, setAdmissionFeeInput] = useState<string>(
    () => getInitialAdminSettingsSync().regularAdmissionFee || ""
  );
  const [admissionFeeSaved, setAdmissionFeeSaved] = useState(false);

  const flashSaveNotice = (msg: string) => {
    setSaveNotice(msg);
    setTimeout(() => setSaveNotice(null), 2600);
  };

  useEffect(() => {
    let active = true;
    hydratePermanentAdminSettings().then((persisted) => {
      if (!active) return;
      setTlList(persisted.tlList);
      setTrList(persisted.trList);
      if (persisted.regularAdmissionFee !== undefined) {
        setAdmissionFeeInput(persisted.regularAdmissionFee);
      }

      const nextTl =
        persisted.selectedTl && persisted.tlList.includes(persisted.selectedTl)
          ? persisted.selectedTl
          : persisted.tlList[0] || "";
      const nextTr =
        persisted.selectedTr && persisted.trList.includes(persisted.selectedTr)
          ? persisted.selectedTr
          : persisted.trList[0] || "";

      // App.tsx owns logoUrl and template hydration; only fill TL/TR defaults if unset
      onChange((prev) => {
        const fillTl = prev.teamLeader ? prev.teamLeader : nextTl;
        const fillTr = prev.teamTrainer ? prev.teamTrainer : nextTr;
        const fillFee =
          prev.regularAdmissionFee !== undefined
            ? prev.regularAdmissionFee
            : persisted.regularAdmissionFee || "";
        if (
          fillTl === prev.teamLeader &&
          fillTr === prev.teamTrainer &&
          fillFee === prev.regularAdmissionFee
        ) {
          return prev;
        }
        return {
          ...prev,
          teamLeader: fillTl,
          teamTrainer: fillTr,
          regularAdmissionFee: fillFee,
        };
      });
    });
    return () => {
      active = false;
    };
  }, [onChange]);

  const logoInputRef = useRef<HTMLInputElement>(null);

  const handleSelectTl = (tlName: string) => {
    onChange((prev) => ({ ...prev, teamLeader: tlName }));
    void savePermanentAdminSettings({ tlList, selectedTl: tlName });
  };

  const handleSelectTr = (trName: string) => {
    onChange((prev) => ({ ...prev, teamTrainer: trName }));
    void savePermanentAdminSettings({ trList, selectedTr: trName });
  };

  const handleAddTl = async () => {
    const trimmed = newTlInput.trim();
    if (!trimmed) return;
    const updated = tlList.includes(trimmed) ? tlList : [...tlList, trimmed];
    setTlList(updated);
    setNewTlInput("");
    onChange((prev) => ({ ...prev, teamLeader: trimmed }));
    await savePermanentAdminSettings({ tlList: updated, selectedTl: trimmed });
    flashSaveNotice(`টিম লিডার "${trimmed}" স্থায়ীভাবে সেভ হয়েছে`);
  };

  const handleDeleteTl = async (nameToDelete: string) => {
    const updated = tlList.filter((item) => item !== nameToDelete);
    setTlList(updated);
    const nextTl = initialData.teamLeader === nameToDelete ? updated[0] || "" : initialData.teamLeader || "";
    onChange((prev) => ({ ...prev, teamLeader: nextTl }));
    await savePermanentAdminSettings({ tlList: updated, selectedTl: nextTl });
    flashSaveNotice(`"${nameToDelete}" তালিকা থেকে ডিলিট করা হয়েছে`);
  };

  const handleClearAllTls = async () => {
    setTlList([]);
    setConfirmClearType(null);
    onChange((prev) => ({ ...prev, teamLeader: "" }));
    await savePermanentAdminSettings({ tlList: [], selectedTl: "" });
    flashSaveNotice("সকল টিম লিডারের নাম ক্লিয়ার করা হয়েছে");
  };

  const handleAddTr = async () => {
    const trimmed = newTrInput.trim();
    if (!trimmed) return;
    const updated = trList.includes(trimmed) ? trList : [...trList, trimmed];
    setTrList(updated);
    setNewTrInput("");
    onChange((prev) => ({ ...prev, teamTrainer: trimmed }));
    await savePermanentAdminSettings({ trList: updated, selectedTr: trimmed });
    flashSaveNotice(`টিম ট্রেনার "${trimmed}" স্থায়ীভাবে সেভ হয়েছে`);
  };

  const handleDeleteTr = async (nameToDelete: string) => {
    const updated = trList.filter((item) => item !== nameToDelete);
    setTrList(updated);
    const nextTr = initialData.teamTrainer === nameToDelete ? updated[0] || "" : initialData.teamTrainer || "";
    onChange((prev) => ({ ...prev, teamTrainer: nextTr }));
    await savePermanentAdminSettings({ trList: updated, selectedTr: nextTr });
    flashSaveNotice(`"${nameToDelete}" তালিকা থেকে ডিলিট করা হয়েছে`);
  };

  const handleClearAllTrs = async () => {
    setTrList([]);
    setConfirmClearType(null);
    onChange((prev) => ({ ...prev, teamTrainer: "" }));
    await savePermanentAdminSettings({ trList: [], selectedTr: "" });
    flashSaveNotice("সকল টিম ট্রেনারের নাম ক্লিয়ার করা হয়েছে");
  };

  const handleSaveAndCloseModal = async () => {
    let nextTlList = tlList;
    let nextTrList = trList;
    let nextSelectedTl = initialData.teamLeader || "";
    let nextSelectedTr = initialData.teamTrainer || "";

    if (newTlInput.trim()) {
      const t = newTlInput.trim();
      if (!nextTlList.includes(t)) nextTlList = [...nextTlList, t];
      nextSelectedTl = t;
      setTlList(nextTlList);
      setNewTlInput("");
    }
    if (newTrInput.trim()) {
      const r = newTrInput.trim();
      if (!nextTrList.includes(r)) nextTrList = [...nextTrList, r];
      nextSelectedTr = r;
      setTrList(nextTrList);
      setNewTrInput("");
    }

    onChange((prev) => ({
      ...prev,
      teamLeader: nextSelectedTl,
      teamTrainer: nextSelectedTr,
    }));
    setShowTlTrModal(false);
    setConfirmClearType(null);
    await savePermanentAdminSettings({
      tlList: nextTlList,
      trList: nextTrList,
      selectedTl: nextSelectedTl,
      selectedTr: nextSelectedTr,
    });
  };

  // Real-time automatic parsing on paste or type
  const handleTextChange = (text: string) => {
    setPasteText(text);
    setParseError(null);
    if (!text.trim()) {
      setParseSuccess(false);
      return;
    }

    try {
      const nameMatch = text.match(/(?:Name|নাম)\s*[:：-]?\s*(.*)/i);
      const emailMatch = text.match(/(?:Email|ইমেইল)\s*[:：-]?\s*(.*)/i);
      const phoneMatch = text.match(/(?:Phone|মোবাইল|ফোন)\s*[:：-]?\s*(.*)/i);
      const refMatch = text.match(/(?:Student\s*ID|Referral\s*Code|Ref\.?\s*ID|রেফার|স্টুডেন্ট\s*আইডি)\s*[:：-]?\s*(.*)/i);
      const teamMatch = text.match(/(?:Team\s*Code|টিম\s*কোড)\s*[:：-]?\s*(.*)/i);
      const tlMatch = text.match(/(?:Team\s*Leader|TL|টিম\s*লিডার|Leader|লিডার)\s*[:：-]?\s*(.*)/i);
      const trMatch = text.match(/(?:Team\s*Trainer|TR|টিম\s*ট্রেনার|Trainer|ট্রেনার)\s*[:：-]?\s*(.*)/i);
      const cashbackMatch = text.match(/(?:Cashback|ক্যাশব্যাক)\s*[:：-]?\s*(.*)/i);
      const amountMatch = text.match(/(?:Amount\s*Paid|পেমেন্ট|টাকা)\s*[:：-]?\s*(.*)/i);
      const dateMatch = text.match(/(?:Date|তারিখ)\s*[:：-]?\s*(.*)/i);
      const methodMatch = text.match(/(?:Payment\s*Method|Method|মাধ্যম)\s*[:：-]?\s*(.*)/i);

      const parsed: Partial<InvoiceData> = {};
      if (nameMatch) parsed.name = nameMatch[1].trim();
      if (emailMatch) parsed.email = emailMatch[1].trim();
      if (phoneMatch) parsed.phone = phoneMatch[1].trim();
      if (refMatch) parsed.referralCode = refMatch[1].trim();
      if (teamMatch) parsed.teamCode = teamMatch[1].trim();

      let updatedTlList = tlList;
      let updatedTrList = trList;

      if (tlMatch) {
        const parsedTl = tlMatch[1].trim();
        parsed.teamLeader = parsedTl;
        if (parsedTl && !updatedTlList.includes(parsedTl)) {
          updatedTlList = [...updatedTlList, parsedTl];
          setTlList(updatedTlList);
        }
      }
      if (trMatch) {
        const parsedTr = trMatch[1].trim();
        parsed.teamTrainer = parsedTr;
        if (parsedTr && !updatedTrList.includes(parsedTr)) {
          updatedTrList = [...updatedTrList, parsedTr];
          setTrList(updatedTrList);
        }
      }
      if (cashbackMatch) parsed.cashback = cashbackMatch[1].trim();
      if (amountMatch) {
        const parsedAmount = amountMatch[1].trim();
        parsed.amountPaid = parsedAmount;
        if (parsedAmount) {
          try {
            localStorage.setItem("last_selected_amount_paid", parsedAmount);
          } catch (err) {
            console.error(err);
          }
        }
      }
      if (dateMatch) parsed.date = dateMatch[1].trim();

      if (methodMatch) {
        const rawMethod = methodMatch[1].trim().toLowerCase();
        if (rawMethod.includes("bkash") || rawMethod.includes("বিকাশ")) parsed.paymentMethod = "Bkash";
        else if (rawMethod.includes("nagad") || rawMethod.includes("নগদ")) parsed.paymentMethod = "Nagad";
        else if (rawMethod.includes("rocket") || rawMethod.includes("রকেট")) parsed.paymentMethod = "Rocket";
        else if (rawMethod.includes("upay") || rawMethod.includes("উপায়")) parsed.paymentMethod = "Upay";
        else if (rawMethod.includes("bank") || rawMethod.includes("ব্যাংক")) parsed.paymentMethod = "Bank";
        else if (rawMethod.includes("upi") || rawMethod.includes("ইউপিআই")) parsed.paymentMethod = "Upi";
        else if (rawMethod.includes("google") || rawMethod.includes("gpay")) parsed.paymentMethod = "Google pay";
      }

      if (Object.keys(parsed).length > 0) {
        const finalTl = parsed.teamLeader || initialData.teamLeader || "";
        const finalTr = parsed.teamTrainer || initialData.teamTrainer || "";
        onChange((prev) => ({
          ...prev,
          teamTrainer: finalTr,
          teamLeader: finalTl,
          ...parsed,
        }));
        if (parsed.teamLeader || parsed.teamTrainer) {
          void savePermanentAdminSettings({
            tlList: updatedTlList,
            trList: updatedTrList,
            selectedTl: finalTl,
            selectedTr: finalTr,
          });
        }
        setParseSuccess(true);
      } else {
        setParseSuccess(false);
      }
    } catch {
      setParseError("পার্সিং ত্রুটি হয়েছে!");
      setParseSuccess(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    setParseError(null);
    pasteTextareaRef.current?.focus();

    if (navigator?.clipboard?.readText) {
      try {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          handleTextChange(text);
          return;
        } else {
          setParseError("ক্লিপবোর্ডে কোনো কপি করা টেক্সট পাওয়া যায়নি! আগে মেসেজ কপি করুন।");
          return;
        }
      } catch {
        setParseError("বক্সে কার্সার সেট করা হয়েছে। সরাসরি Paste (Ctrl+V) করুন।");
        return;
      }
    } else {
      setParseError("বক্সে কার্সার সেট করা হয়েছে। দয়া করে সরাসরি পেস্ট (Ctrl+V) করুন।");
    }
  };

  const handleClearPasteText = () => {
    setPasteText("");
    setParseSuccess(false);
    setParseError(null);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimizedLogo = await optimizeLogoImageToDataUrl(file, 400);
      onChange((prev) => ({ ...prev, logoUrl: optimizedLogo }));
      await savePermanentAdminSettings({ logoUrl: optimizedLogo });
      flashSaveNotice("লোগো স্থায়ীভাবে সেভ হয়েছে");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "লোগো আপলোড করা যায়নি।";
      flashSaveNotice(msg);
      console.error("Failed to upload logo", err);
    } finally {
      if (logoInputRef.current) {
        logoInputRef.current.value = "";
      }
    }
  };

  const handleDeleteLogo = async () => {
    onChange((prev) => ({ ...prev, logoUrl: "" }));
    await savePermanentAdminSettings({ logoUrl: "" });
    flashSaveNotice("আপলোড করা লোগো ডিলিট করা হয়েছে");
  };

  const handleSetTodayDate = () => {
    const today = getTodayFormattedDate();
    onChange({ ...initialData, date: today });
  };

  const shareUrl = generatedId
    ? buildShareUrl(generatedId, invoiceTemplate, initialData.regularAdmissionFee)
    : "";

  const handleCopyLink = async () => {
    if (!generatedId) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateRandomTxId = () => {
    const startLetters = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let randomString = startLetters[Math.floor(Math.random() * startLetters.length)];
    for (let i = 0; i < 9; i++) {
      randomString += chars[Math.floor(Math.random() * chars.length)];
    }
    onChange({ ...initialData, transactionId: randomString });
  };

  const inputClassName =
    "w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#0E2954] focus:ring-2 focus:ring-[#0E2954]/10 transition";

  return (
    <div className="bg-white rounded-2xl border border-slate-200 divide-y divide-slate-200 text-slate-800">
      {/* Header Row */}
      <div className="p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-bold text-base text-slate-900 tracking-tight">ইনভয়েস এডিটর</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            তথ্য পেস্ট বা এডিট করে লাইভ লিংক ও PNG তৈরি করুন
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTlTrModal(true)}
          className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 px-3.5 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
        >
          <Users className="w-3.5 h-3.5 text-[#0E2954]" />
          TL / TR ম্যানেজ
        </button>
      </div>

      {/* 01. Auto-Parse Zone */}
      <div className="p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">01. দ্রুত তথ্য পেস্ট</h3>

          <div className="flex items-center gap-2">
            {pasteText && (
              <button
                type="button"
                onClick={handleClearPasteText}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 px-3 py-1.5 min-h-[36px] rounded-lg transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                মুছুন
              </button>
            )}

            <button
              type="button"
              onClick={handlePasteFromClipboard}
              className="inline-flex items-center gap-1.5 bg-[#0E2954] hover:bg-[#0B2042] text-white px-3.5 py-1.5 min-h-[36px] rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              পেস্ট করুন
            </button>
          </div>
        </div>

        <textarea
          ref={pasteTextareaRef}
          placeholder="মেসেজ পেস্ট করুন (অটোমেটিক পার্স হবে):&#10;Name : Student Name&#10;Email : student@gmail.com&#10;Phone : 01700000000&#10;Student ID : 8302946&#10;Team Code : 336251"
          value={pasteText}
          onChange={(e) => handleTextChange(e.target.value)}
          className="w-full h-24 bg-slate-50/60 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0E2954] focus:ring-2 focus:ring-[#0E2954]/10 transition"
        />

        {parseSuccess && (
          <div className="flex items-center gap-2 text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg text-xs font-medium">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>তথ্য অটো-পার্স হয়ে নিচের ফর্মে বসে গেছে।</span>
          </div>
        )}

        {parseError && (
          <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
            {parseError}
          </p>
        )}
      </div>

      {/* 02. Student & Payment Details */}
      <div className="p-5 flex flex-col gap-4">
        <h3 className="text-sm font-semibold text-slate-900">02. শিক্ষার্থীর তথ্য ও পেমেন্ট</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">নাম (ID Holder)</label>
            <input
              type="text"
              placeholder="শিক্ষার্থীর নাম"
              value={initialData.name}
              onChange={(e) => onChange({ ...initialData, name: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">ইমেইল (Email ID)</label>
            <input
              type="email"
              placeholder="ইমেইল এড্রেস"
              value={initialData.email}
              onChange={(e) => onChange({ ...initialData, email: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">ফোন নাম্বার (Phone)</label>
            <input
              type="text"
              placeholder="মোবাইল নাম্বার"
              value={initialData.phone}
              onChange={(e) => onChange({ ...initialData, phone: e.target.value })}
              className={`${inputClassName} tabular-nums`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">স্টুডেন্ট আইডি (Student ID)</label>
            <input
              type="text"
              placeholder="Student ID"
              value={initialData.referralCode}
              onChange={(e) => onChange({ ...initialData, referralCode: e.target.value })}
              className={`${inputClassName} font-mono tabular-nums`}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">টিম কোড (Team Code)</label>
            <input
              type="text"
              value={initialData.teamCode}
              onChange={(e) => onChange({ ...initialData, teamCode: e.target.value })}
              className={`${inputClassName} font-mono tabular-nums`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">ক্যাশব্যাক (Cashback)</label>
            <input
              type="text"
              value={initialData.cashback}
              onChange={(e) => onChange({ ...initialData, cashback: e.target.value })}
              className={`${inputClassName} tabular-nums`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-600">পেমেন্ট (Paid)</label>
              <div className="flex items-center gap-1">
                {(["599", "499"] as const).map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      onChange({ ...initialData, amountPaid: amt });
                      try {
                        localStorage.setItem("last_selected_amount_paid", amt);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold tabular-nums transition cursor-pointer border ${
                      initialData.amountPaid === amt
                        ? "bg-[#0E2954] text-white border-[#0E2954]"
                        : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
                    }`}
                  >
                    {getCurrencySymbol(initialData.paymentMethod)}{amt}
                  </button>
                ))}
              </div>
            </div>
            <div className="relative">
              <input
                type="text"
                value={initialData.amountPaid}
                onChange={(e) => {
                  const val = e.target.value;
                  onChange({ ...initialData, amountPaid: val });
                  try {
                    if (val.trim()) {
                      localStorage.setItem("last_selected_amount_paid", val.trim());
                    }
                  } catch (err) {
                    console.error(err);
                  }
                }}
                placeholder="599 বা 499"
                className={`${inputClassName} pr-8 tabular-nums`}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                {getCurrencySymbol(initialData.paymentMethod)}
              </span>
            </div>
          </div>
        </div>

        {/* Formal Invoice Only: Main Admission Fee for Special Discount Calculation */}
        {invoiceTemplate === "formal" && (() => {
          const sym = getCurrencySymbol(initialData.paymentMethod);
          const feeNum = Number(String(initialData.regularAdmissionFee || "").replace(/[^\d.]/g, ""));
          const paidNum = Number(String(initialData.amountPaid || "").replace(/[^\d.]/g, ""));
          const validDiscount =
            Number.isFinite(feeNum) && Number.isFinite(paidNum) && feeNum > 0 && paidNum >= 0 && feeNum > paidNum;
          const diff = validDiscount ? feeNum - paidNum : 0;
          const pct = validDiscount ? Math.round((diff / feeNum) * 100) : 0;

          const handleSaveAdmissionFee = async () => {
            const cleanFee = admissionFeeInput.trim();
            onChange((prev) => ({ ...prev, regularAdmissionFee: cleanFee }));
            await savePermanentAdminSettings({ regularAdmissionFee: cleanFee });
            setAdmissionFeeSaved(true);
            setTimeout(() => setAdmissionFeeSaved(false), 2200);
          };

          return (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  মূল অ্যাডমিশন ফি (ডিসকাউন্ট হিসাবের জন্য)
                </label>
                <span className="text-[11px] text-slate-500">শুধু এই ফরমাল ইনভয়েসে</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={admissionFeeInput}
                    onChange={(e) => setAdmissionFeeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        void handleSaveAdmissionFee();
                      }
                    }}
                    placeholder="যেমন 1500 বা 2000"
                    className={`${inputClassName} pr-8 tabular-nums bg-white`}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400 pointer-events-none">
                    {sym}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSaveAdmissionFee()}
                  className="h-9 px-4 rounded-lg bg-[#0E2954] hover:bg-[#133A70] text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shrink-0"
                >
                  {admissionFeeSaved ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      সেভ হয়েছে
                    </>
                  ) : (
                    "সেভ"
                  )}
                </button>
              </div>
              {validDiscount && (
                <p className="text-[11.5px] font-medium text-emerald-700 tabular-nums">
                  ইনভয়েসে দেখাবে: Special Discount — {pct}% OFF
                </p>
              )}
            </div>
          );
        })()}

        {/* Payment Method + Quick Chips */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-medium text-slate-600">পেমেন্ট মেথড (Payment Method)</label>
            <span className="text-xs text-slate-500">ক্লিক করে সরাসরি বদলান</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <select
              value={initialData.paymentMethod}
              onChange={(e) => {
                const selectedMethod = e.target.value as InvoiceData["paymentMethod"];
                onChange({ ...initialData, paymentMethod: selectedMethod });
                try {
                  localStorage.setItem("last_selected_payment_method", selectedMethod);
                } catch (err) {
                  console.error(err);
                }
              }}
              className="sm:col-span-5 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#0E2954] cursor-pointer"
            >
              <option value="Bkash">bKash (বিকাশ)</option>
              <option value="Nagad">Nagad (নগদ)</option>
              <option value="Rocket">Rocket (রকেট)</option>
              <option value="Upay">Upay (উপায়)</option>
              <option value="Bank">Bank (ব্যাংক)</option>
              <option value="Upi">UPI (ইউপিআই)</option>
              <option value="Google pay">Google Pay</option>
            </select>

            <div className="sm:col-span-7 flex flex-wrap gap-1.5">
              {(
                [
                  { value: "Bkash", label: "bKash" },
                  { value: "Nagad", label: "Nagad" },
                  { value: "Rocket", label: "Rocket" },
                  { value: "Bank", label: "Bank" },
                  { value: "Upi", label: "UPI" },
                  { value: "Google pay", label: "GPay" },
                ] as const
              ).map((item) => {
                const active = initialData.paymentMethod === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => {
                      onChange({ ...initialData, paymentMethod: item.value });
                      try {
                        localStorage.setItem("last_selected_payment_method", item.value);
                      } catch (err) {
                        console.error(err);
                      }
                    }}
                    className={`px-2.5 py-1.5 min-h-[34px] rounded-lg text-xs font-semibold transition cursor-pointer border whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-[#0E2954] text-white border-[#0E2954]"
                        : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Date & Transaction ID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-600">তারিখ (Activation Date)</label>
              <button
                type="button"
                onClick={handleSetTodayDate}
                className="text-xs font-semibold text-[#0E2954] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Calendar className="w-3 h-3" /> আজকের তারিখ
              </button>
            </div>
            <input
              type="text"
              value={initialData.date}
              onChange={(e) => onChange({ ...initialData, date: e.target.value })}
              className={`${inputClassName} tabular-nums`}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">ট্রানজেকশন আইডি (TxID)</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={initialData.transactionId}
                onChange={(e) => onChange({ ...initialData, transactionId: e.target.value })}
                className={`${inputClassName} font-mono tabular-nums flex-1`}
              />
              <button
                type="button"
                onClick={generateRandomTxId}
                className="w-10 h-10 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-lg transition flex items-center justify-center shrink-0 cursor-pointer"
                title="নতুন র‍্যান্ডম আইডি"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 03. Team Leader & Team Trainer */}
      <div className="p-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">03. টিম লিডার (TL) ও টিম ট্রেনার (TR)</h3>
          <button
            type="button"
            onClick={() => setShowTlTrModal(true)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E2954] hover:underline cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" /> নতুন যোগ / ডিলিট
          </button>
        </div>

        {saveNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium px-3 py-2 rounded-lg flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            {saveNotice}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Team Leader */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600">টিম লিডার (TL)</label>
              <button
                type="button"
                onClick={() => {
                  setActiveModalTab("tl");
                  setShowTlTrModal(true);
                }}
                className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer tabular-nums"
              >
                + ম্যানেজ ({tlList.length})
              </button>
            </div>
            <select
              value={initialData.teamLeader || ""}
              onChange={(e) => handleSelectTl(e.target.value)}
              className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#0E2954] cursor-pointer"
            >
              <option value="">-- টিম লিডার সিলেক্ট করুন --</option>
              {tlList.map((tl, idx) => (
                <option key={idx} value={tl}>
                  {tl}
                </option>
              ))}
            </select>
            {tlList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {tlList.map((tl, idx) => {
                  const isActive = initialData.teamLeader === tl;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectTl(tl)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer border ${
                        isActive
                          ? "bg-[#0E2954] text-white border-[#0E2954]"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {tl}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Team Trainer */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600">টিম ট্রেনার (TR)</label>
              <button
                type="button"
                onClick={() => {
                  setActiveModalTab("tr");
                  setShowTlTrModal(true);
                }}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer tabular-nums"
              >
                + ম্যানেজ ({trList.length})
              </button>
            </div>
            <select
              value={initialData.teamTrainer || ""}
              onChange={(e) => handleSelectTr(e.target.value)}
              className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:border-emerald-700 cursor-pointer"
            >
              <option value="">-- টিম ট্রেনার সিলেক্ট করুন --</option>
              {trList.map((tr, idx) => (
                <option key={idx} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
            {trList.length > 0 && (
              <div className="flex flex-wrap gap-1.5 max-h-20 overflow-y-auto">
                {trList.map((tr, idx) => {
                  const isActive = initialData.teamTrainer === tr;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectTr(tr)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition cursor-pointer border ${
                        isActive
                          ? "bg-emerald-700 text-white border-emerald-700"
                          : "bg-slate-50 hover:bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {tr}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 04. Company Branding & Permanent Logo */}
      <div className="p-5 flex flex-col gap-3.5">
        <h3 className="text-sm font-semibold text-slate-900">04. কোম্পানি ব্র্যান্ডিং ও লোগো</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">কোম্পানির নাম</label>
            <input
              type="text"
              value={initialData.companyName}
              onChange={(e) => onChange({ ...initialData, companyName: e.target.value })}
              className={inputClassName}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-slate-600">ওয়েবসাইট</label>
            <input
              type="text"
              value={initialData.companyWebsite}
              onChange={(e) => onChange({ ...initialData, companyWebsite: e.target.value })}
              className={inputClassName}
            />
          </div>
        </div>

        <input
          type="file"
          ref={logoInputRef}
          onChange={handleLogoUpload}
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
        />

        {sanitizeImageSrc(initialData.logoUrl) ? (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-3">
              <img
                src={sanitizeImageSrc(initialData.logoUrl)}
                alt="Saved Logo"
                className="w-10 h-10 rounded-full object-contain border border-slate-200 bg-white p-0.5"
                referrerPolicy="no-referrer"
              />
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-900">স্থায়ী লোগো সংরক্ষিত আছে</span>
                <span className="text-xs text-slate-500">ডিলিট না করলে এটিই থাকবে</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 min-h-[36px] rounded-lg transition cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" />
                পরিবর্তন
              </button>
              <button
                type="button"
                onClick={handleDeleteLogo}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-3 py-1.5 min-h-[36px] rounded-lg transition cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                ডিলিট
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 py-2 px-3.5 min-h-[40px] rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-[#0E2954]" />
              লোগো আপলোড ও সেভ করুন
            </button>
            <span className="text-xs text-slate-500">বর্তমানে ডিফল্ট লোগো সক্রিয়</span>
          </div>
        )}
      </div>

      {/* Primary Action Footer */}
      <div className="p-5 bg-slate-50/70 rounded-b-2xl flex flex-col gap-3">
        {/* Persistent Invoice Design Switcher */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-700 shrink-0">ইনভয়েস ডিজাইন</span>
          <div className="grid grid-cols-2 bg-slate-200/80 p-1 rounded-xl gap-1 flex-1 max-w-[260px]">
            <button
              type="button"
              onClick={() => onTemplateChange("classic")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                invoiceTemplate === "classic"
                  ? "bg-[#0E2954] text-white shadow-2xs"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              ক্লাসিক ডিজাইন
            </button>
            <button
              type="button"
              onClick={() => onTemplateChange("formal")}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                invoiceTemplate === "formal"
                  ? "bg-[#0E2954] text-white shadow-2xs"
                  : "text-slate-700 hover:text-slate-900"
              }`}
            >
              ফরমাল ডিজাইন
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="sm:col-span-7 min-h-[44px] bg-[#0E2954] hover:bg-[#0B2042] text-white py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isSaving ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                সেভ হচ্ছে...
              </>
            ) : (
              "ইনভয়েস কনফার্ম ও লিঙ্ক তৈরি"
            )}
          </button>

          <button
            type="button"
            onClick={onDownload}
            disabled={isDownloading}
            className="sm:col-span-5 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {isDownloading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                তৈরি হচ্ছে...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                ডাউনলোড PNG
              </>
            )}
          </button>
        </div>

        {generatedId && (
          <div className="pt-3 border-t border-slate-200 flex flex-col gap-2">
            <span className="text-xs font-semibold text-emerald-700">
              লাইভ ভেরিফিকেশন লিঙ্ক প্রস্তুত
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-800 select-all outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="flex-1 sm:flex-none min-h-[40px] bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "কপি হয়েছে" : "লিঙ্ক কপি"}
                </button>
                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 sm:flex-none min-h-[40px] bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 px-3.5 py-2 rounded-lg text-xs font-semibold transition flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  খুলুন
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* TL & TR MANAGEMENT MODAL */}
      {showTlTrModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[1000] flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl border border-slate-200 flex flex-col gap-5 relative text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-base text-slate-900">TL ও TR নাম ব্যবস্থাপনা</h3>
                <p className="text-xs text-slate-500 mt-0.5">টিম লিডার ও ট্রেনারদের নাম সেভ ও সুইচ করুন</p>
              </div>
              <button
                type="button"
                onClick={() => setShowTlTrModal(false)}
                className="w-9 h-9 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setActiveModalTab("tl")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer tabular-nums ${
                  activeModalTab === "tl"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                টিম লিডার ({tlList.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveModalTab("tr")}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition cursor-pointer tabular-nums ${
                  activeModalTab === "tr"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                টিম ট্রেনার ({trList.length})
              </button>
            </div>

            {activeModalTab === "tl" && (
              <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="নতুন টিম লিডারের নাম..."
                    value={newTlInput}
                    onChange={(e) => setNewTlInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTl())}
                    className="flex-1 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold focus:outline-none focus:border-[#0E2954]"
                  />
                  <button
                    type="button"
                    onClick={handleAddTl}
                    className="bg-[#0E2954] hover:bg-[#0B2042] text-white px-4 h-10 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-4 h-4" /> সেভ
                  </button>
                </div>

                <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">সংরক্ষিত টিম লিডার</span>
                    {tlList.length > 0 &&
                      (confirmClearType === "tl" ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleClearAllTls}
                            className="text-xs font-semibold text-white bg-red-600 hover:bg-red-700 px-2.5 py-1 rounded cursor-pointer"
                          >
                            হ্যাঁ, মুছুন
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearType(null)}
                            className="text-xs font-medium text-slate-700 bg-slate-200 hover:bg-slate-300 px-2.5 py-1 rounded cursor-pointer"
                          >
                            না
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearType("tl")}
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          সব ক্লিয়ার
                        </button>
                      ))}
                  </div>
                  {tlList.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">
                      এখনো কোনো টিম লিডার যোগ করা হয়নি
                    </p>
                  ) : (
                    tlList.map((item, idx) => {
                      const isSelected = initialData.teamLeader === item;
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition border ${
                            isSelected
                              ? "bg-blue-50/70 border-blue-200 text-[#0E2954]"
                              : "bg-slate-50 border-slate-200 text-slate-800"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectTl(item)}
                            className="flex items-center gap-2 flex-1 text-left cursor-pointer"
                          >
                            <span className="tabular-nums text-slate-400">{idx + 1}.</span>
                            <span>{item}</span>
                            {isSelected && (
                              <span className="text-[11px] font-semibold text-[#2563EB]">· Active</span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTl(item)}
                            className="text-red-600 hover:bg-red-50 px-2 py-1 rounded transition cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            ডিলিট
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeModalTab === "tr" && (
              <div className="flex flex-col gap-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="নতুন টিম ট্রেনারের নাম..."
                    value={newTrInput}
                    onChange={(e) => setNewTrInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddTr())}
                    className="flex-1 h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-semibold focus:outline-none focus:border-emerald-700"
                  />
                  <button
                    type="button"
                    onClick={handleAddTr}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 h-10 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-4 h-4" /> সেভ
                  </button>
                </div>

                <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-500">সংরক্ষিত টিম ট্রেনার</span>
                    {trList.length > 0 &&
                      (confirmClearType === "tr" ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleClearAllTrs}
                            className="text-xs font-semibold text-white bg-red-600 hover:bg-red-700 px-2.5 py-1 rounded cursor-pointer"
                          >
                            হ্যাঁ, মুছুন
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearType(null)}
                            className="text-xs font-medium text-slate-700 bg-slate-200 hover:bg-slate-300 px-2.5 py-1 rounded cursor-pointer"
                          >
                            না
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearType("tr")}
                          className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                        >
                          সব ক্লিয়ার
                        </button>
                      ))}
                  </div>
                  {trList.length === 0 ? (
                    <p className="text-xs text-slate-400 py-4 text-center">
                      এখনো কোনো টিম ট্রেনার যোগ করা হয়নি
                    </p>
                  ) : (
                    trList.map((item, idx) => {
                      const isSelected = initialData.teamTrainer === item;
                      return (
                        <div
                          key={idx}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition border ${
                            isSelected
                              ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                              : "bg-slate-50 border-slate-200 text-slate-800"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectTr(item)}
                            className="flex items-center gap-2 flex-1 text-left cursor-pointer"
                          >
                            <span className="tabular-nums text-slate-400">{idx + 1}.</span>
                            <span>{item}</span>
                            {isSelected && (
                              <span className="text-[11px] font-semibold text-emerald-700">· Active</span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTr(item)}
                            className="text-red-600 hover:bg-red-50 px-2 py-1 rounded transition cursor-pointer inline-flex items-center gap-1 text-xs font-medium"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            ডিলিট
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSaveAndCloseModal}
                className="w-full min-h-[42px] bg-[#0E2954] hover:bg-[#0B2042] text-white py-2.5 rounded-xl font-semibold text-xs transition cursor-pointer"
              >
                সেভ ও বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
