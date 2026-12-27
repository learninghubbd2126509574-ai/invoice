import React from "react";
import { InvoiceData } from "../types";
import {
  InvoicePaymentIcon,
  getPaymentMethodDisplayName,
} from "./BrandLogos";
import {
  UnityEarningEmblem,
  ScallopedVerifiedBadge,
  AdminSignatureSvg,
} from "./InvoiceShared";
import { QRCodeSVG } from "qrcode.react";
import { sanitizeImageSrc } from "../utils/security";

interface FormalInvoicePreviewProps {
  data: InvoiceData;
  verificationUrl?: string;
  captureId?: string;
}

/**
 * Clean Swiss-Minimal Formal Invoice Design (Template 2)
 * Closely matches the executive navy-header minimalist receipt layout while displaying all existing student invoice details.
 */
export const FormalInvoicePreview: React.FC<FormalInvoicePreviewProps> = ({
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
    amountPaid = "599",
    paymentMethod = "Bkash",
    companyName = "Unity Earning",
    companyWebsite = "www.unityearning.com",
    transactionId = "DG7K4M9P2X",
    date = "December 26, 2026",
    logoUrl,
  } = data;

  const safeLogoUrl = sanitizeImageSrc(logoUrl);

  const trimmedCompany = (companyName || "Unity Earning").trim();
  const cleanWebsite = (companyWebsite || "www.unityearning.com")
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/\/+$/, "");
  const cleanTxId = (transactionId || "DG7K4M9P2X").trim().replace(/^#+/, "");
  const cleanStudentId = (referralCode || "0000000").trim();
  const invoiceNumber =
    data.id && data.id.startsWith("UE")
      ? `UE-${data.id.slice(2).replace(/^-+/, "")}`
      : `UE-${cleanStudentId}`;

  const cleanLeaderName =
    !teamLeader || teamLeader === "N/A"
      ? null
      : teamLeader.trim().replace(/^tl\s+/i, "");

  const cleanTrainerName =
    !teamTrainer || teamTrainer === "N/A"
      ? null
      : teamTrainer.trim().replace(/^tr\s+/i, "");

  const paymentDisplayName = getPaymentMethodDisplayName(paymentMethod);
  const shareLink =
    verificationUrl ||
    (typeof window !== "undefined"
      ? `${window.location.origin}/?id=${data.id || `UE${cleanStudentId}`}&tpl=formal`
      : `https://${cleanWebsite}`);

  return (
    <div
      id={captureId}
      className="w-[680px] bg-white text-[#0B234A] flex flex-col font-sans select-none mx-auto relative overflow-hidden"
    >
      {/* 1. Solid Corporate Navy Header */}
      <div className="bg-[#0B234A] px-9 py-6 flex items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-[54px] h-[54px] rounded-full shrink-0 overflow-hidden flex items-center justify-center">
            {safeLogoUrl ? (
              <img
                src={safeLogoUrl}
                alt={trimmedCompany}
                className="w-full h-full object-cover rounded-full block"
                referrerPolicy="no-referrer"
              />
            ) : (
              <UnityEarningEmblem className="w-full h-full block" />
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <h1 className="text-[26px] font-bold tracking-[-0.02em] text-white leading-none truncate">
              {trimmedCompany}
            </h1>
            <span className="text-[13px] font-medium text-[#CBD7E8] mt-1.5 leading-none">
              Official account invoice
            </span>
          </div>
        </div>

        <div className="border border-white/65 rounded-[4px] px-4 py-2 shrink-0">
          <span className="text-[12px] font-bold tracking-[0.09em] uppercase text-white leading-none whitespace-nowrap">
            STUDENT ACCOUNT
          </span>
        </div>
      </div>

      {/* 2. Invoice Number & Status Strip */}
      <div className="px-9 pt-7">
        <div className="bg-[#F2F5FA] rounded-[6px] px-6 py-5 flex items-center justify-between gap-6">
          <div className="flex flex-col">
            <span className="text-[13px] font-medium text-[#52657D] leading-none">
              Invoice number
            </span>
            <span className="text-[30px] font-extrabold text-[#0B234A] tracking-[-0.02em] tabular-nums leading-none mt-2">
              {invoiceNumber}
            </span>
          </div>

          <div className="flex flex-col items-end text-right shrink-0">
            <span className="text-[13.5px] font-extrabold text-[#0B234A] tracking-[0.07em] uppercase leading-none">
              ACTIVE
            </span>
            <span className="text-[14px] font-medium text-[#475C76] tabular-nums mt-2 leading-none">
              {date}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Account Information Ledger */}
      <div className="px-9 pt-7">
        <h2 className="text-[16px] font-extrabold text-[#0B234A] pb-2.5 border-b border-[#DCE4EE] leading-none">
          Account information
        </h2>

        <div className="divide-y divide-[#E8EDF4]">
          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Account holder
            </span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <span className="text-[14.5px] font-bold text-[#0B234A] truncate">
                {name}
              </span>
              <ScallopedVerifiedBadge className="w-3.5 h-3.5 shrink-0" />
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              WhatsApp number
            </span>
            <span className="text-[14.5px] font-semibold text-[#0B234A] tabular-nums">
              {phone}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Student ID
            </span>
            <span className="text-[14.5px] font-semibold text-[#0B234A] tabular-nums">
              {cleanStudentId}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Gmail address
            </span>
            <span className="text-[14.5px] font-bold text-[#0B234A] text-right truncate max-w-[390px]">
              {email}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Team code
            </span>
            <span className="text-[14.5px] font-semibold text-[#0B234A] tabular-nums">
              {teamCode || "N/A"}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Team leader
            </span>
            {cleanLeaderName ? (
              <span className="text-[14.5px] font-bold text-[#0B234A] text-right truncate max-w-[390px]">
                <span className="uppercase mr-1.5">TL</span>
                {cleanLeaderName}
              </span>
            ) : (
              <span className="text-[14px] font-medium text-slate-400">N/A</span>
            )}
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Team trainer
            </span>
            {cleanTrainerName ? (
              <span className="text-[14.5px] font-bold text-[#0B234A] text-right truncate max-w-[390px]">
                <span className="uppercase mr-1.5">TR</span>
                {cleanTrainerName}
              </span>
            ) : (
              <span className="text-[14px] font-medium text-slate-400">N/A</span>
            )}
          </div>
        </div>
      </div>

      {/* 4. Payment & Transaction Ledger */}
      <div className="px-9 pt-7">
        <h2 className="text-[16px] font-extrabold text-[#0B234A] pb-2.5 border-b border-[#DCE4EE] leading-none">
          Payment &amp; transaction
        </h2>

        <div className="divide-y divide-[#E8EDF4]">
          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Amount paid
            </span>
            <span className="text-[14.5px] font-bold text-[#0B234A] tabular-nums text-right">
              {amountPaid}৳
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Cashback received
            </span>
            <span className="text-[14.5px] font-bold text-[#156E3A] tabular-nums text-right">
              {cashback}৳
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Payment method
            </span>
            <span className="inline-flex items-center gap-2 shrink-0">
              <InvoicePaymentIcon method={paymentMethod} sizeClass="w-[22px] h-[22px] rounded-[5px]" />
              <span className="text-[14.5px] font-bold text-[#0B234A]">
                {paymentDisplayName}
              </span>
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Transaction ID
            </span>
            <span className="text-[14px] font-semibold font-mono uppercase text-[#0B234A] tabular-nums tracking-[0.04em] text-right">
              {cleanTxId}
            </span>
          </div>

          <div className="py-3 flex items-center justify-between gap-6">
            <span className="text-[14.5px] font-normal text-[#5A6E85] shrink-0">
              Invoice date
            </span>
            <span className="text-[14.5px] font-bold text-[#0B234A] tabular-nums text-right">
              {date}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Verification QR Code & Admin Signature */}
      <div className="px-9 pt-8 pb-6 flex items-end justify-between gap-6 mt-auto">
        <div className="flex items-center gap-4 min-w-0">
          <div className="p-1.5 bg-white border border-[#DCE4EE] rounded-[4px] shrink-0">
            <QRCodeSVG value={shareLink} size={74} fgColor="#0B234A" bgColor="#FFFFFF" level="M" />
          </div>

          <div className="flex flex-col gap-1.5 text-[12.5px] leading-tight min-w-0">
            <span className="text-[#475C76] truncate">
              Verify:{" "}
              <span className="font-bold text-[#0B234A]">{cleanWebsite}</span>
            </span>
            <span className="text-[#475C76] font-medium tabular-nums truncate">
              No: {invoiceNumber}
            </span>
            <span className="text-[#5A6E85] font-normal tabular-nums truncate">
              {date}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0">
          <AdminSignatureSvg
            gradientId="formalAdminSigInk"
            className="w-[152px] h-[42px] -mb-0.5 select-none overflow-visible"
          />
          <div className="w-[156px] border-t border-[#475569]/70 pt-1.5">
            <span className="text-[12px] font-extrabold text-[#0B234A] tracking-[0.03em] leading-none block text-center">
              Admin
            </span>
          </div>
        </div>
      </div>

      {/* 6. Minimal Bottom Footer Bar */}
      <div className="border-t border-[#E2E8F0] px-9 py-4 flex items-center justify-between gap-4 text-[12.5px] text-[#475C76] font-medium">
        <span className="truncate">{cleanWebsite}</span>
        <span className="truncate text-right">{trimmedCompany} E-Learning Platform</span>
      </div>
    </div>
  );
};
