import React from "react";
import { InvoiceData } from "../types";
import {
  InvoicePaymentIcon,
  getPaymentMethodDisplayName,
  getPaymentMethodTextClass,
  getPaymentMethodBorderTopClass,
} from "./BrandLogos";
import { QRCodeSVG } from "qrcode.react";

interface InvoicePreviewProps {
  data: InvoiceData;
  verificationUrl?: string;
  isSharedPage?: boolean;
  captureId?: string;
}

/**
 * Top Brand Emblem for Unity Earning
 */
const UnityEarningEmblem: React.FC<{ className?: string }> = ({
  className = "w-16 h-16",
}) => (
  <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="ueNavyRing" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#164B8A" />
        <stop offset="100%" stopColor="#0B2548" />
      </linearGradient>
      <linearGradient id="ueLeafLeft" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#2ECC71" />
        <stop offset="100%" stopColor="#1E8449" />
      </linearGradient>
      <linearGradient id="ueLeafRight" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#68D391" />
        <stop offset="100%" stopColor="#27AE60" />
      </linearGradient>
    </defs>

    <circle cx="48" cy="48" r="42.5" fill="#F4F9FD" />
    <path
      d="M 68 10 A 43 43 0 1 0 88 63 A 39 39 0 1 1 68 10 Z"
      fill="url(#ueNavyRing)"
    />
    <path
      d="M 68 10 A 43 43 0 0 1 88 63 A 40 40 0 0 0 65 13 Z"
      fill="#7FB3D5"
      opacity="0.65"
    />
    <path
      d="M 46.5 78 C 25 72 19 51 24 33 C 34 38 43 51 46.5 78 Z"
      fill="url(#ueLeafLeft)"
    />
    <path
      d="M 49.5 78 C 71 72 77 51 72 33 C 62 38 53 51 49.5 78 Z"
      fill="url(#ueLeafRight)"
    />
    <circle cx="48" cy="27" r="6.8" fill="#13457D" />
    <path
      d="M 30 35 C 39 42 57 42 66 35 C 59 46 53 56 48 75 C 43 56 37 46 30 35 Z"
      fill="#0F3460"
    />
  </svg>
);

export const InvoicePreview: React.FC<InvoicePreviewProps> = ({
  data,
  verificationUrl = "",
  captureId = "invoice-capture-area",
}) => {
  const {
    name = "Md Sakib Hassan",
    email = "mdsakibassan826@gmail.com",
    phone = "01952390826",
    referralCode = "5373259",
    teamCode = "336251",
    teamLeader = "",
    teamTrainer = "",
    cashback = "300",
    amountPaid = "499",
    paymentMethod = "Bkash",
    companyName = "Unity Earning",
    companyWebsite = "www.unityearning.com",
    transactionId = "TR-608C9-654",
    date = "October 31, 2026",
    logoUrl,
  } = data;

  const shareLink =
    verificationUrl ||
    (typeof window !== "undefined"
      ? `${window.location.origin}/?id=${data.id || "demo"}`
      : `https://${companyWebsite}`);

  const trimmedCompany = (companyName || "Unity Earning").trim();
  const companyParts = trimmedCompany.split(/\s+/);
  const primaryBrandWord = companyParts[0] || "UNITY";
  const secondaryBrandWords = companyParts.slice(1).join(" ");

  const cleanLeaderName =
    !teamLeader || teamLeader === "N/A"
      ? null
      : teamLeader.trim().replace(/^tl\s+/i, "");

  const cleanTrainerName =
    !teamTrainer || teamTrainer === "N/A"
      ? null
      : teamTrainer.trim().replace(/^tr\s+/i, "");

  const cleanTxId = (transactionId || "TR-608C9-654").replace(/^#+/, "");
  const cleanWebsite = (companyWebsite || "www.unityearning.com").replace(/^https?:\/\//, "");
  const paymentDisplayName = getPaymentMethodDisplayName(paymentMethod);
  const paymentTextColorClass = getPaymentMethodTextClass(paymentMethod);
  const paymentBorderTopClass = getPaymentMethodBorderTopClass(paymentMethod);

  return (
    <div
      id={captureId}
      className="w-[680px] bg-white text-[#0E2954] flex flex-col font-sans select-none mx-auto relative overflow-hidden"
    >
      {/* =========================================================
          1. TOP HEADER: BRAND LOCKUP + VERIFIED & SECURE SEAL
         ========================================================= */}
      <div className="px-9 pt-6 pb-4 flex items-center justify-between relative z-20">
        {/* Left: Emblem + Brand Typography */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0">
            {logoUrl ? (
              <div className="w-[62px] h-[62px] rounded-full bg-white border border-slate-200/90 p-0.5 flex items-center justify-center overflow-hidden shadow-xs">
                <img
                  src={logoUrl}
                  alt={trimmedCompany}
                  className="w-full h-full object-contain rounded-full"
                  referrerPolicy="no-referrer"
                />
              </div>
            ) : (
              <UnityEarningEmblem className="w-[62px] h-[62px]" />
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <h1 className="text-[28px] font-extrabold tracking-[-0.02em] leading-none uppercase whitespace-nowrap">
              <span className="text-[#0B2548]">{primaryBrandWord}</span>
              {secondaryBrandWords && (
                <>
                  {" "}
                  <span className="text-[#1D4E89]">{secondaryBrandWords}</span>
                </>
              )}
            </h1>
            <span className="text-[11.5px] font-bold text-[#0E2954] tracking-[0.23em] uppercase mt-1.5 leading-none">
              E-LEARNING PLATFORM
            </span>
            <div className="flex items-center gap-2.5 mt-1.5 text-[11.5px] font-semibold text-[#1D4E89] tracking-[0.06em] leading-none">
              <span>Learn</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#2DA87E]" aria-hidden="true" />
              <span>Grow</span>
              <span className="w-1.5 h-1.5 rounded-full bg-[#2DA87E]" aria-hidden="true" />
              <span>Earn</span>
            </div>
          </div>
        </div>

        {/* Right: Vertical Hairline + Verified & Secure Badge */}
        <div className="flex items-center gap-5 shrink-0">
          <div className="h-12 w-[1px] bg-[#CBD5E1]" aria-hidden="true" />
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 36 40" className="w-8 h-9 shrink-0" aria-hidden="true">
              <path
                d="M18 2 L33 8 V19 C33 28.5 26.5 35.8 18 38.5 C9.5 35.8 3 28.5 3 19 V8 L18 2 Z"
                fill="#0D2D5E"
              />
              <circle cx="18" cy="20" r="7.5" fill="none" stroke="#FFFFFF" strokeWidth="2.1" />
              <path
                d="M14.5 20.2 L17 22.7 L22 17.5"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="flex flex-col">
              <span className="text-[13px] font-extrabold text-[#0B2548] leading-tight">
                Verified &amp; Secure
              </span>
              <span className="text-[11px] font-medium text-[#526D82] leading-tight mt-0.5">
                Your Trust, Our Priority
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle top divider */}
      <div className="mx-9 border-b border-[#E2E8F0]" />

      {/* =========================================================
          2. SLANTED CORPORATE NAVY TITLE RIBBON + DATE / SECURE ID CARD
          ========================================================= */}
      <div className="px-9 py-3.5 flex items-stretch gap-3">
        {/* Left: Executive Corporate Navy Ribbon with Double-Slash Accent Cut */}
        <div className="relative flex-1 min-w-0 h-[82px] flex items-center pl-4 pr-12">
          <svg
            viewBox="0 0 362 82"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="navyRibbonMain" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1E528E" />
                <stop offset="55%" stopColor="#103160" />
                <stop offset="100%" stopColor="#091E3F" />
              </linearGradient>
            </defs>
            {/* Main slanted corporate navy body */}
            <path
              d="M13,0 H346 L317,82 H13 C5.8,82 0,76.2 0,69 V13 C0,5.8 5.8,0 13,0 Z"
              fill="url(#navyRibbonMain)"
            />
            {/* Crisp angled trailing accent stripe matching the reference */}
            <polygon points="352,0 361,0 332,82 323,82" fill="#103160" />
          </svg>

          {/* Foreground Content: Crisp White Document Icon + Title & Subtitle */}
          <div className="relative z-10 flex items-center gap-3 min-w-0">
            <svg viewBox="0 0 40 46" className="w-[34px] h-[40px] shrink-0" fill="none" aria-hidden="true">
              <path
                d="M6,2 H26 L36,12 V40 C36,42.5 34,44.5 31.5,44.5 H6 C3.5,44.5 1.5,42.5 1.5,40 V6.5 C1.5,4 3.5,2 6,2 Z"
                fill="#FFFFFF"
              />
              <path d="M26,2 V10 C26,11.1 26.9,12 28,12 H36 Z" fill="#C7D9EE" />
              <rect x="7.5" y="16" width="8.5" height="2.8" rx="1.4" fill="#9BB6D6" />
              <rect x="7.5" y="22.5" width="21" height="2.6" rx="1.3" fill="#143A6E" opacity="0.72" />
              <rect x="7.5" y="28.5" width="21" height="2.6" rx="1.3" fill="#143A6E" opacity="0.58" />
              <rect x="7.5" y="34.5" width="13.5" height="2.6" rx="1.3" fill="#143A6E" opacity="0.72" />
            </svg>

            <div className="flex flex-col min-w-0">
              <h2 className="text-[20.5px] font-extrabold text-white tracking-[-0.01em] leading-none uppercase whitespace-nowrap">
                INVOICE / RECEIPT
              </h2>
              <p className="text-[10.5px] font-medium text-[#D5E3F5] mt-1.5 leading-none whitespace-nowrap">
                Purchase Confirmation &amp; Payment Details
              </p>
            </div>
          </div>
        </div>

        {/* Right: Structured Invoice Date & Secure ID Card */}
        <div className="w-[244px] shrink-0 h-[82px] rounded-xl bg-[#F7FAFD] border border-[#CFDCEE] overflow-hidden flex flex-col justify-between">
          {/* Top Half: Navy Calendar Icon + Invoice Date */}
          <div className="flex-1 px-3 flex items-center gap-2.5 border-b border-[#DCE5F0]">
            <div className="w-5 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] text-[#0E2954]" fill="none" aria-hidden="true">
                <rect x="3" y="5" width="18" height="16" rx="2.8" stroke="currentColor" strokeWidth="2" fill="#FFFFFF" />
                <path d="M3 10H21" stroke="currentColor" strokeWidth="1.9" />
                <path d="M8 3V6.5M16 3V6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="8" cy="14" r="1.2" fill="currentColor" />
                <circle cx="12" cy="14" r="1.2" fill="currentColor" />
                <circle cx="16" cy="14" r="1.2" fill="currentColor" />
                <circle cx="8" cy="17.5" r="1.2" fill="currentColor" />
                <circle cx="12" cy="17.5" r="1.2" fill="currentColor" />
              </svg>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-medium text-[#526D82] leading-none">
                Invoice Date
              </span>
              <span className="text-[13.5px] font-extrabold text-[#0B2548] tabular-nums leading-none mt-1 whitespace-nowrap">
                {date}
              </span>
            </div>
          </div>

          {/* Bottom Half: Padlock Icon + Secure ID Capsule */}
          <div className="px-3 py-[6px] flex items-center gap-2 bg-[#EEF3F9]">
            <div className="w-5 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" className="w-[15px] h-[15px] text-[#1E4D89]" fill="none" aria-hidden="true">
                <rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="currentColor" />
                <path d="M8 10.5V7.8C8 5.5 9.8 3.8 12 3.8C14.2 3.8 16 5.5 16 7.8V10.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
                <circle cx="12" cy="15.5" r="1.4" fill="#FFFFFF" />
              </svg>
            </div>
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[10px] font-bold text-[#334E68] leading-none whitespace-nowrap shrink-0">
                Secure ID:
              </span>
              <span className="bg-[#E1EAF5] border border-[#C9D8EB] rounded-full px-2 py-[3px] text-[10px] font-extrabold text-[#0B2548] font-mono tabular-nums tracking-[-0.02em] leading-none whitespace-nowrap">
                EL-{referralCode || "5373259"}-{teamCode || "336251"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          3. ACTIVATION SUCCESSFUL STATUS BANNER
         ========================================================= */}
      <div className="px-9 pt-1">
        <div className="bg-gradient-to-r from-[#ECF8F1] via-[#F2FBF5] to-[#ECF8F1] border border-[#BCE4CB] rounded-xl px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-9 h-9 rounded-full bg-[#22A559] flex items-center justify-center text-white shrink-0 shadow-xs">
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 fill-none stroke-current"
                strokeWidth="3"
                aria-hidden="true"
              >
                <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-[15.5px] font-extrabold text-[#156E3A] leading-tight">
                Activation Successful
              </span>
              <span className="text-[11.5px] font-medium text-[#335C44] leading-tight mt-0.5">
                System Verified ID
              </span>
            </div>
          </div>

          <div className="bg-white/85 border border-[#9CD5B3] rounded-full px-3.5 py-1.5 flex items-center gap-1.5 shrink-0">
            <span className="w-3.5 h-3.5 rounded-full bg-[#1C8E4B] text-white flex items-center justify-center shrink-0">
              <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 fill-none stroke-current" strokeWidth="2.8" aria-hidden="true">
                <polyline points="13 4.5 6.5 11 3 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-[11px] font-extrabold text-[#156E3A] tracking-[0.08em] uppercase leading-none">
              ACTIVE
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================
          4. MAIN 2-COLUMN BODY: ACCOUNT DETAILS + OFFICIAL STATUS SEAL
         ========================================================= */}
      <div className="px-9 pt-3.5 grid grid-cols-12 gap-4 items-stretch">
        {/* LEFT (8 cols): ACCOUNT DETAILS TABLE */}
        <div className="col-span-8 rounded-xl border border-[#CBD8E8] bg-white overflow-hidden flex flex-col shadow-[0_2px_10px_rgba(14,41,84,0.04)]">
          {/* Executive Corporate Navy Header */}
          <div className="bg-gradient-to-r from-[#0B2548] via-[#133A6E] to-[#1B4F91] px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-white/15 border border-white/20 flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-white fill-current shrink-0" aria-hidden="true">
                  <circle cx="12" cy="7.5" r="4" />
                  <path d="M4.5 20.2c0-3.8 3.3-6.7 7.5-6.7s7.5 2.9 7.5 6.7H4.5z" />
                </svg>
              </div>
              <span className="text-[12px] font-extrabold text-white tracking-[0.08em] uppercase leading-none">
                ACCOUNT DETAILS
              </span>
            </div>
            <span className="text-[9.5px] font-bold text-[#CBE0F8] tracking-[0.12em] uppercase">
              VERIFIED PROFILE
            </span>
          </div>

          {/* 7 Clean Structured Data Rows */}
          <div className="divide-y divide-[#E2EAF3] flex-1 flex flex-col">
            {/* Row 1: ID Holder (Blue checkmark right after the name) */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F4F8FC] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E6EEF9] border border-[#D2E0F2] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#133A6E] fill-current" aria-hidden="true">
                    <circle cx="12" cy="7.5" r="3.8" />
                    <path d="M5 19.8c0-3.5 3.1-6.2 7-6.2s7 2.7 7 6.2H5z" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  ID Holder
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-white flex items-center gap-1.5 min-w-0">
                <span className="text-[14px] font-extrabold text-[#0B2548] truncate">
                  {name}
                </span>
                <svg
                  viewBox="0 0 24 24"
                  className="w-3.5 h-3.5 shrink-0"
                  aria-hidden="true"
                >
                  <path
                    d="M20.08 8.65 Q25 12 20.08 15.35 Q21.19 21.19 15.35 20.08 Q12 25 8.65 20.08 Q2.81 21.19 3.92 15.35 Q-1 12 3.92 8.65 Q2.81 2.81 8.65 3.92 Q12 -1 15.35 3.92 Q21.19 2.81 20.08 8.65 Z"
                    fill="#1877F2"
                  />
                  <path
                    d="M8.3 12.2 L10.8 14.7 L15.8 9.4"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.55"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Row 2: Email ID */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F8FAFD] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E8F0FA] border border-[#D4E2F3] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#133A6E] fill-current" aria-hidden="true">
                    <path d="M3 6.5A2.5 2.5 0 0 1 5.5 4h13A2.5 2.5 0 0 1 21 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5v-11zm2.2-.3 6.8 5.1 6.8-5.1H5.2zm13.8 2-6.4 4.8a1 1 0 0 1-1.2 0L5 8.2v9.3c0 .3.2.5.5.5h13c.3 0 .5-.2.5-.5V8.2z" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  Email ID
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-[#FAFCFF] flex items-center min-w-0">
                <span className="text-[12.5px] font-bold text-[#0E2954] truncate">
                  {email}
                </span>
              </div>
            </div>

            {/* Row 3: Phone */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F4F8FC] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E6EEF9] border border-[#D2E0F2] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#133A6E] fill-current" aria-hidden="true">
                    <path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2z" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  Phone
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-white flex items-center min-w-0">
                <span className="text-[13px] font-extrabold text-[#0B2548] tabular-nums tracking-tight truncate">
                  {phone}
                </span>
              </div>
            </div>

            {/* Row 4: Student ID */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F8FAFD] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E8F0FA] border border-[#D4E2F3] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#133A6E] fill-current" aria-hidden="true">
                    <path d="M12 3 1 8.5 12 14l9-4.5V16h2V8.5L12 3zm-6 9.3v3.5C6 18.1 8.7 20 12 20s6-1.9 6-4.2v-3.5l-6 3-6-3z" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  Student ID
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-[#FAFCFF] flex items-center min-w-0">
                <span className="text-[13.5px] font-extrabold text-[#0B2548] tabular-nums tracking-[0.02em] truncate">
                  {referralCode}
                </span>
              </div>
            </div>

            {/* Row 5: Team Code */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F4F8FC] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E6EEF9] border border-[#D2E0F2] flex items-center justify-center shrink-0">
                  <svg
                    viewBox="0 0 24 24"
                    className="w-3.5 h-3.5 text-[#133A6E] fill-none stroke-current"
                    strokeWidth="2.4"
                    aria-hidden="true"
                  >
                    <polyline points="8 7 3 12 8 17" strokeLinecap="round" strokeLinejoin="round" />
                    <polyline points="16 7 21 12 16 17" strokeLinecap="round" strokeLinejoin="round" />
                    <line x1="13.5" y1="5" x2="10.5" y2="19" strokeLinecap="round" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  Team Code
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-white flex items-center min-w-0">
                <span className="text-[13.5px] font-extrabold text-[#0B2548] tabular-nums tracking-[0.02em] truncate">
                  {teamCode}
                </span>
              </div>
            </div>

            {/* Row 6: Team Leader (TL boxed badge, name unboxed plain text) */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F8FAFD] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E8F0FA] border border-[#D4E2F3] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#133A6E] fill-current" aria-hidden="true">
                    <circle cx="9" cy="8" r="3.4" />
                    <path d="M2.5 19.2c0-3.1 2.9-5.5 6.5-5.5s6.5 2.4 6.5 5.5H2.5z" />
                    <circle cx="17" cy="9" r="2.6" />
                    <path d="M15.3 14.3c3 .3 5.2 2.2 5.2 4.9h-3.6c-.1-1.9-.7-3.6-1.6-4.9z" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  Team Leader
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-[#FAFCFF] flex items-center gap-2 min-w-0">
                {cleanLeaderName ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#1D63D8] text-white shrink-0">
                      TL
                    </span>
                    <span className="text-[13px] font-extrabold text-[#0B2548] truncate">
                      {cleanLeaderName}
                    </span>
                  </div>
                ) : (
                  <span className="text-[13px] font-bold text-slate-400">N/A</span>
                )}
              </div>
            </div>

            {/* Row 7: Team Trainer (TR boxed badge, name unboxed plain text) */}
            <div className="grid grid-cols-12 items-center min-h-[39px] flex-1">
              <div className="col-span-5 h-full px-3 py-1.5 bg-[#F4F8FC] border-r border-[#E2EAF3] flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-md bg-[#E6EEF9] border border-[#D2E0F2] flex items-center justify-center shrink-0">
                  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[#133A6E] fill-current" aria-hidden="true">
                    <circle cx="10" cy="9" r="3.4" />
                    <path d="M3.5 20c0-3.1 2.9-5.5 6.5-5.5s6.5 2.4 6.5 5.5H3.5z" />
                    <polygon points="18,3 19.1,5.3 21.6,5.6 19.8,7.4 20.2,9.9 18,8.7 15.8,9.9 16.2,7.4 14.4,5.6 16.9,5.3" />
                  </svg>
                </div>
                <span className="text-[12px] font-bold text-[#1E3A5F] whitespace-nowrap">
                  Team Trainer
                </span>
              </div>
              <div className="col-span-7 h-full px-3.5 py-1.5 bg-white flex items-center gap-2 min-w-0">
                {cleanTrainerName ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-[#169B55] text-white shrink-0">
                      TR
                    </span>
                    <span className="text-[13px] font-extrabold text-[#0B2548] truncate">
                      {cleanTrainerName}
                    </span>
                  </div>
                ) : (
                  <span className="text-[13px] font-bold text-slate-400">N/A</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT (4 cols): CLEAN WHITE OFFICIAL STATUS SEAL CARD */}
        <div className="col-span-4 rounded-xl border border-[#CBD8E8] bg-white flex flex-col justify-between items-center text-center relative overflow-hidden shadow-[0_2px_10px_rgba(14,41,84,0.04)]">
          <div className="w-full h-1 bg-[#133A6E]" />

          <div className="px-4 py-4 flex flex-col items-center justify-center flex-1 w-full">
            <span className="text-[9.5px] font-extrabold text-[#486581] tracking-[0.16em] uppercase mb-3">
              OFFICIAL STATUS
            </span>

            {/* Formal Institutional Verification Seal */}
            <div className="relative w-[86px] h-[86px] flex items-center justify-center mb-3.5">
              <svg viewBox="0 0 96 96" className="w-full h-full" aria-hidden="true">
                <defs>
                  <linearGradient id="sealBgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F4F8FC" />
                    <stop offset="100%" stopColor="#ECF6F0" />
                  </linearGradient>
                  <linearGradient id="sealShieldGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#1E9655" />
                    <stop offset="100%" stopColor="#136F3D" />
                  </linearGradient>
                </defs>

                {/* Crisp Concentric Seal Rings */}
                <circle cx="48" cy="48" r="45" fill="url(#sealBgGrad)" stroke="#CBD8E8" strokeWidth="1" />
                <circle cx="48" cy="48" r="40" fill="#FFFFFF" stroke="#103260" strokeWidth="1.75" />
                <circle
                  cx="48"
                  cy="48"
                  r="35.2"
                  fill="none"
                  stroke="#1B8F50"
                  strokeWidth="1"
                  strokeDasharray="1.6 3.2"
                  strokeLinecap="round"
                  opacity="0.6"
                />

                {/* Centered Formal Verification Shield */}
                <path
                  d="M48 25.5 L66 32.2 V46.5 C66 58.6 58.2 67.8 48 71.5 C37.8 67.8 30 58.6 30 46.5 V32.2 L48 25.5 Z"
                  fill="url(#sealShieldGrad)"
                />
                {/* Fine Inner Shield Hairline */}
                <path
                  d="M48 29.2 L62.5 34.6 V46.3 C62.5 56.2 56.3 63.9 48 67.2 C39.7 63.9 33.5 56.2 33.5 46.3 V34.6 L48 29.2 Z"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.15"
                  opacity="0.42"
                />
                {/* Balanced White Checkmark */}
                <path
                  d="M40.5 48.2 L45.6 53.3 L56 42.2"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <span className="text-[13px] font-extrabold text-[#0B2548] tracking-[0.07em] uppercase leading-tight">
              ID ACTIVATION
            </span>
            <span className="text-[20px] font-black text-[#177D48] tracking-[0.03em] uppercase leading-tight mt-0.5">
              SUCCESSFUL
            </span>

            <div className="w-10 h-[1.5px] rounded-full bg-[#CBD5E1] my-3" aria-hidden="true" />

            <p className="text-[11px] font-semibold text-[#334E68] leading-[1.45]">
              Your account is now
              <br />
              active and ready to use.
            </p>
          </div>

          <div className="w-full bg-[#F0F5FA] border-t border-[#D8E2EE] py-2 px-3 flex items-center justify-center gap-1.5">
            <span className="text-[10px] font-bold text-[#526D82] uppercase tracking-wider">
              ID REF:
            </span>
            <span className="text-[11px] font-extrabold font-mono text-[#0B2548] tabular-nums">
              #{referralCode || "5373259"}
            </span>
          </div>
        </div>
      </div>

      {/* =========================================================
          5. THREE EXECUTIVE FINANCIAL SUMMARY CARDS
         ========================================================= */}
      <div className="px-9 pt-3.5 grid grid-cols-3 gap-3.5">
        {/* Card 1: Cashback Received */}
        <div className="overflow-hidden rounded-xl border border-[#CBD8E8] border-t-[3px] border-t-[#1E9E56] bg-white px-3.5 py-3 flex items-center gap-3 shadow-[0_2px_6px_rgba(14,41,84,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-[#22A559] text-white flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 fill-none stroke-current"
              strokeWidth="2.3"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 0 0-15.4-6.4L3 8" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="3 3 3 8 8 8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 12a9 9 0 0 0 15.4 6.4L21 16" strokeLinecap="round" strokeLinejoin="round" />
              <polyline points="16 16 21 16 21 21" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>

          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#476282] tracking-[0.06em] uppercase leading-none">
              CASHBACK RECEIVED
            </span>
            <div className="flex items-center justify-between gap-1.5 mt-1.5">
              <div className="flex items-baseline">
                <span className="text-[21px] font-black text-[#0B2548] tabular-nums tracking-tight leading-none">
                  {cashback}
                </span>
                <span className="text-[15px] font-extrabold text-[#0B2548] ml-0.5 leading-none">
                  ৳
                </span>
              </div>
              <span className="bg-[#EAF7EF] border border-[#A8DEBE] text-[#156E3A] text-[8.5px] font-extrabold px-2 py-0.5 rounded-full tracking-wider uppercase shrink-0">
                BONUS
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Payment Method (Logo replaces wallet icon, name beside it) */}
        <div
          className={`overflow-hidden rounded-xl border border-[#CBD8E8] border-t-[3px] ${paymentBorderTopClass} bg-white px-3.5 py-3 flex items-center gap-3 shadow-[0_2px_6px_rgba(14,41,84,0.03)]`}
        >
          <InvoicePaymentIcon method={paymentMethod} />

          <div className="flex flex-col items-start flex-1 min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#476282] tracking-[0.06em] uppercase leading-none">
              PAYMENT METHOD
            </span>
            <span
              className={`mt-1.5 font-black tracking-[-0.02em] leading-none truncate max-w-full ${
                paymentMethod === "Google pay" ? "text-[16px]" : "text-[19px]"
              } ${paymentTextColorClass}`}
            >
              {paymentDisplayName}
            </span>
            <span className="mt-1.5 text-[9px] font-bold text-[#334E68] bg-[#EEF3F9] border border-[#D4DFEC] px-2 py-0.5 rounded-full leading-none whitespace-nowrap">
              Paid via {paymentDisplayName}
            </span>
          </div>
        </div>

        {/* Card 3: Amount Paid */}
        <div className="overflow-hidden rounded-xl border border-[#CBD8E8] border-t-[3px] border-t-[#0E2954] bg-white px-3.5 py-3 flex items-center gap-3 shadow-[0_2px_6px_rgba(14,41,84,0.03)]">
          <div className="w-10 h-10 rounded-xl bg-[#0F2E5C] text-white flex items-center justify-center shrink-0">
            <svg
              viewBox="0 0 24 24"
              className="w-5 h-5 fill-none stroke-current"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2.5" y="6" width="19" height="12" rx="2.2" />
              <circle cx="12" cy="12" r="2.7" />
              <path d="M6 9.5h.01M18 14.5h.01" strokeWidth="2.6" />
            </svg>
          </div>

          <div className="flex flex-col flex-1 min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#476282] tracking-[0.06em] uppercase leading-none">
              AMOUNT PAID
            </span>
            <div className="flex items-center justify-between gap-1.5 mt-1.5">
              <div className="flex items-baseline">
                <span className="text-[21px] font-black text-[#0B2548] tabular-nums tracking-tight leading-none">
                  {amountPaid}
                </span>
                <span className="text-[15px] font-extrabold text-[#0B2548] ml-0.5 leading-none">
                  ৳
                </span>
              </div>
              <span className="bg-[#EAF7EF] border border-[#A8DEBE] text-[#156E3A] text-[9px] font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shrink-0">
                <svg
                  viewBox="0 0 16 16"
                  className="w-2.5 h-2.5 fill-none stroke-current"
                  strokeWidth="2.8"
                  aria-hidden="true"
                >
                  <polyline points="13.5 4 6 11.5 2.5 8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Paid
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================
          6. THANK YOU BANNER (NAVY GRADUATION CAP & BOOKS)
         ========================================================= */}
      <div className="px-9 pt-3.5">
        <div className="rounded-xl border border-[#CFDCEE] bg-gradient-to-r from-[#F1F6FC] via-[#F5F9FE] to-[#EAF2FA] px-5 py-3 flex items-center justify-between relative overflow-hidden">
          <div className="flex items-center min-w-0">
            <div className="w-11 h-11 rounded-full bg-white border border-[#C6D6EA] flex items-center justify-center text-[#133A6E] shrink-0">
              <svg
                viewBox="0 0 32 32"
                className="w-6 h-6 fill-none stroke-current"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 13l5-5 5.5 2 3.5-2.5 6 2 6-2.5v9l-4.5 3.5-5.5 4.5a2.5 2.5 0 0 1-3.4-.2L8 17l-5-4z" />
                <path d="M13.5 10l-3.2 3.2a1.8 1.8 0 0 0 2.5 2.5l3.7-3.2" />
                <path d="M17.5 19.5l2.5 2" />
                <path d="M14.5 21.8l2 1.6" />
              </svg>
            </div>

            <div className="h-10 w-[1px] bg-[#C8D6E8] mx-4 shrink-0" aria-hidden="true" />

            <div className="flex flex-col min-w-0">
              <span className="text-[20px] font-extrabold italic text-[#0B2548] leading-tight">
                Thank You!
              </span>
              <p className="text-[12px] font-semibold text-[#1E3A5F] leading-snug mt-0.5">
                We appreciate your trust in {trimmedCompany}.
              </p>
              <p className="text-[11.5px] font-medium text-[#486581] leading-snug">
                Keep learning, keep earning.
              </p>
            </div>
          </div>

          {/* Right Vector Illustration: Executive Navy Mortarboard Cap + Books */}
          <div className="shrink-0 pl-3">
            <svg viewBox="0 0 132 72" className="w-[118px] h-[62px]" aria-hidden="true">
              <ellipse cx="66" cy="67" rx="52" ry="2.8" fill="#CBD8E8" opacity="0.7" />
              {/* Bottom Hardcover Book */}
              <path d="M22 56 H104 A4.5 4.5 0 0 1 108.5 60.5 A4.5 4.5 0 0 1 104 65 H22 Z" fill="#1D4E89" />
              <rect x="26" y="58" width="76" height="5" rx="2" fill="#FFFFFF" />
              <line x1="30" y1="60.5" x2="97" y2="60.5" stroke="#CBD5E1" strokeWidth="1" />
              <rect x="20" y="56" width="8" height="9" rx="2" fill="#133A6E" />
              {/* Top Hardcover Book */}
              <path d="M29 45.5 H97 A4.5 4.5 0 0 1 101.5 50 A4.5 4.5 0 0 1 97 54.5 H29 Z" fill="#0F2E5C" />
              <rect x="33" y="47.5" width="62" height="5" rx="2" fill="#F8FAFC" />
              <line x1="37" y1="50" x2="91" y2="50" stroke="#CBD5E1" strokeWidth="1" />
              <rect x="27" y="45.5" width="7" height="9" rx="2" fill="#091E3F" />
              {/* Graduation Mortarboard Cap */}
              <polygon points="63,11 102,22.5 63,34 24,22.5" fill="#0B2548" />
              <polygon points="63,11 102,22.5 63,24.5 24,22.5" fill="#1D4E89" />
              <path d="M43 27.5 V38 C43 42.5 83 42.5 83 38 V27.5 L63 34 L43 27.5 Z" fill="#103160" />
              {/* Subtle Gold Tassel */}
              <circle cx="63" cy="22.5" r="2.2" fill="#E59F24" />
              <path d="M63 22.5 L92 26.5 V39" fill="none" stroke="#C98718" strokeWidth="1.7" />
              <polygon points="89.5,39 94.5,39 95.5,44.5 88.5,44.5" fill="#E59F24" />
            </svg>
          </div>
        </div>
      </div>

      {/* =========================================================
          7. TWO CLEAN TRUST & SECURITY NOTICE BARS
         ========================================================= */}
      <div className="px-9 pt-3 flex flex-col gap-2">
        <div className="rounded-lg border border-[#CFDCEE] bg-[#F2F6FC] px-3.5 py-2 flex items-center gap-2.5">
          <div className="w-5 h-5 rounded-full bg-[#133A6E] text-white flex items-center justify-center shrink-0">
            <span className="text-[11px] font-serif italic font-bold leading-none">i</span>
          </div>
          <p className="text-[11.5px] font-medium text-[#1E3A5F] leading-snug">
            {trimmedCompany} is a trusted online e-learning platform.
          </p>
        </div>

        <div className="rounded-lg border border-[#C3E5CF] bg-[#EFF8F2] px-3.5 py-2 flex items-center gap-2.5">
          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
            <path
              d="M12 2 L21 5.5 V12 C21 17.5 17.2 21.5 12 23 C6.8 21.5 3 17.5 3 12 V5.5 L12 2 Z"
              fill="#1E8E49"
            />
            <path
              d="M9 12.2 L11.1 14.3 L15.5 9.8"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-[11.5px] font-medium text-[#155231] leading-snug">
            Your security and satisfaction are our top priority.
          </p>
        </div>
      </div>

      {/* Horizontal Rule */}
      <div className="mx-9 mt-3.5 border-t border-[#E2E8F0]" />

      {/* =========================================================
          8. THREE-COLUMN FOOTER METADATA (TxID + Admin Signature | QR | Stay Connected)
         ========================================================= */}
      <div className="px-9 py-3.5 grid grid-cols-3 items-center">
        <div className="pr-4 border-r border-[#E2E8F0] h-full flex flex-col justify-between items-start">
          <div>
            <span className="text-[10.5px] font-semibold text-[#526D82] block leading-none">
              Transaction ID
            </span>
            <span className="text-[15px] font-extrabold text-[#0B2548] font-mono tabular-nums tracking-tight mt-1 block leading-none">
              #{cleanTxId}
            </span>
          </div>

          {/* Left-Aligned Straight Executive Fountain-Pen Signature (Jihadul Islam) */}
          <div className="mt-2 flex flex-col items-start">
            <svg
              viewBox="0 0 236 64"
              className="w-[148px] h-[40px] -mb-0.5 select-none overflow-visible"
              fill="none"
              aria-label="Jihadul Islam Signature"
            >
              <defs>
                <linearGradient id="adminSigInk" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#082458" />
                  <stop offset="55%" stopColor="#103E8A" />
                  <stop offset="100%" stopColor="#0A2D6B" />
                </linearGradient>
              </defs>

              <g>
                <path
                  d="M 16 20 C 24 13, 40 11, 42 16 C 43 21, 33 41, 25 54 C 20 61, 12 59, 13 52 C 14 45, 25 40, 41 38 C 44 35, 46 31, 47 30 C 46 34, 46 38, 49 38 C 53 31, 57 16, 59 13 C 60 12, 57 25, 55 38 C 58 32, 61 29, 63 32 C 64 35, 63 37, 65 38 C 68 32, 71 29, 73 31 C 71 35, 68 38, 70 38 C 72 38, 74 34, 75 31 C 74 35, 74 38, 76 38 C 79 32, 82 29, 84 31 C 82 35, 79 38, 81 38 C 84 34, 87 17, 89 13 C 90 12, 87 26, 85 38 C 87 38, 89 34, 91 31 C 90 35, 90 38, 92 38 C 94 38, 96 34, 97 31 C 96 35, 96 38, 99 38 C 102 32, 106 17, 108 13 C 109 12, 105 26, 103 38 C 104 39, 108 38, 112 36"
                  stroke="url(#adminSigInk)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 42 16 C 40 24, 32 41, 25 54"
                  stroke="url(#adminSigInk)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.92"
                />
                <path
                  d="M 59 13 C 58 21, 56 30, 55 38 M 89 13 C 88 21, 86 30, 85 38 M 108 13 C 106 21, 104 30, 103 38"
                  stroke="url(#adminSigInk)"
                  strokeWidth="2.15"
                  strokeLinecap="round"
                  opacity="0.88"
                />
                <circle cx="47.5" cy="23" r="1.25" fill="#0B3375" />
                <path
                  d="M 118 21 C 123 14, 135 12, 138 16 C 139 19, 132 29, 125 39 C 121 43, 116 42, 118 38 C 120 35, 128 36, 134 37 C 138 34, 141 30, 142 29 C 143 32, 146 35, 143 38 C 141 39, 137 38, 138 36 C 140 35, 145 36, 148 35 C 152 27, 156 15, 158 13 C 159 12, 156 25, 153 38 C 156 32, 160 30, 162 32 C 160 36, 156 38, 158 38 C 160 38, 163 34, 165 31 C 164 34, 164 37, 166 38 C 169 31, 172 30, 173 37 C 176 31, 179 30, 180 37 C 183 31, 186 31, 187 36 C 189 38, 204 37, 228 37"
                  stroke="url(#adminSigInk)"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M 138 16 C 135 23, 130 31, 125 39 M 158 13 C 157 21, 155 29, 153 38"
                  stroke="url(#adminSigInk)"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  opacity="0.9"
                />
                <path
                  d="M 34 48 Q 128 47.5, 222 48"
                  stroke="#124596"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  opacity="0.82"
                />
              </g>
            </svg>

            <div className="w-[140px] border-t border-[#475569]/70 pt-1">
              <span className="text-[11.5px] font-extrabold text-[#0B2548] tracking-[0.04em] leading-none block text-center">
                Admin
              </span>
            </div>
          </div>
        </div>

        <div className="px-4 border-r border-[#E2E8F0] h-full flex flex-col items-center justify-center text-center">
          <span className="text-[10.5px] font-semibold text-[#334E68] mb-1.5 leading-none">
            Scan to Visit
          </span>
          <div className="p-1.5 bg-white border-[1.5px] border-[#0E2954] rounded-md shadow-2xs">
            <QRCodeSVG value={shareLink} size={52} fgColor="#0E2954" bgColor="#FFFFFF" level="M" />
          </div>
          <span className="text-[10.5px] font-semibold text-[#1E3A5F] mt-1.5 leading-none">
            {cleanWebsite}
          </span>
        </div>

        <div className="pl-4 h-full flex flex-col items-end justify-center text-right">
          <span className="text-[11px] font-semibold text-[#334E68] mb-2 leading-none">
            Stay Connected
          </span>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-[#1877F2] text-white flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                <path d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V6.65c0-1.05.29-1.73 1.76-1.73z" />
              </svg>
            </div>
            <div className="w-6 h-6 rounded-full bg-[#FF0000] text-white flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
              </svg>
            </div>
            <div className="w-6 h-6 rounded-full bg-[#229ED9] text-white flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                <path d="M18.3 5.7 4.2 11.1c-.9.4-.9.9-.2 1.1l3.6 1.1 8.3-5.2c.4-.2.8-.1.5.2l-6.8 6.1-.2 3.7c.4 0 .6-.2.8-.4l1.9-1.8 3.9 2.9c.7.4 1.2.2 1.4-.7l2.4-11.4c.3-1-.4-1.4-1.5-1z" />
              </svg>
            </div>
            <div className="w-6 h-6 rounded-full bg-[#25D366] text-white flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
                <path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2z" />
              </svg>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-[#1E3A5F] mt-2 leading-none">
            {cleanWebsite}
          </span>
        </div>
      </div>

      {/* =========================================================
          9. BOTTOM CORPORATE NAVY FOOTER BAR (MATCHED LOGO)
         ========================================================= */}
      <div className="bg-gradient-to-r from-[#091E3F] via-[#0E2954] to-[#133A6E] text-white px-9 py-3.5 flex items-center justify-between mt-auto">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 overflow-hidden">
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={trimmedCompany}
                className="w-full h-full object-cover rounded-full block"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UnityEarningEmblem className="w-full h-full block" />
            )}
          </div>
          <span className="text-[11.5px] font-extrabold tracking-[0.07em] uppercase text-white">
            {trimmedCompany.toUpperCase()} E-LEARNING PLATFORM
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[11.5px] font-medium text-slate-200">
          <span>Learn</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#38BDF8]" aria-hidden="true" />
          <span>Grow</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#2ECC71]" aria-hidden="true" />
          <span>Earn</span>
        </div>
      </div>
    </div>
  );
};
