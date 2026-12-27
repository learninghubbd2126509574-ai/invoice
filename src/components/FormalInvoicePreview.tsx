import React, { useMemo } from "react";
import { InvoiceData } from "../types";
import {
  InvoicePaymentIcon,
  getPaymentMethodDisplayName,
  getCurrencySymbol,
  formatCurrencyAmount,
} from "./BrandLogos";
import { getFormattedActivationTime } from "../utils/dateUtils";
import {
  UnityEarningEmblem,
  ScallopedVerifiedBadge,
  AdminSignatureSvg,
  InvoiceSecurityWatermark,
} from "./InvoiceShared";
import { QRCodeSVG } from "qrcode.react";
import { sanitizeImageSrc } from "../utils/security";
import {
  User,
  Phone,
  IdCard,
  Mail,
  Hash,
  Users,
  Award,
  Banknote,
  RotateCcw,
  Wallet,
  ReceiptText,
  ShieldCheck,
  Tag,
  Globe,
} from "lucide-react";

interface FormalInvoicePreviewProps {
  data: InvoiceData;
  verificationUrl?: string;
  captureId?: string;
}

/**
 * Refined Executive Formal Invoice Design (Template 2)
 * Crisp high-contrast typography, structured ledger cards, subtle zebra striping,
 * and Swiss corporate-navy balance for crystal-clear mobile & WhatsApp readability.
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
    regularAdmissionFee = "",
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
  const currencySymbol = getCurrencySymbol(paymentMethod);

  const activationTime = useMemo(
    () => getFormattedActivationTime(data.createdAt),
    [data.createdAt]
  );

  const parsedAmount = Number(String(amountPaid).replace(/[^\d.]/g, ""));
  const parsedAdmissionFee = Number(String(regularAdmissionFee).replace(/[^\d.]/g, ""));
  const hasDiscount =
    Number.isFinite(parsedAdmissionFee) &&
    Number.isFinite(parsedAmount) &&
    parsedAdmissionFee > 0 &&
    parsedAmount >= 0 &&
    parsedAdmissionFee > parsedAmount;
  const discountAmount = hasDiscount ? parsedAdmissionFee - parsedAmount : 0;
  const discountPercent = hasDiscount
    ? Math.round((discountAmount / parsedAdmissionFee) * 100)
    : 0;
  const formattedAmountPaid = formatCurrencyAmount(amountPaid);
  const formattedCashback = formatCurrencyAmount(cashback);

  const currencyGlyphClass =
    "font-['Noto_Sans_Bengali','Plus_Jakarta_Sans',sans-serif] font-medium text-[15.5px] leading-none";
  const shareLink =
    verificationUrl ||
    (typeof window !== "undefined"
      ? `${window.location.origin}/?id=${data.id || `UE${cleanStudentId}`}&tpl=formal`
      : `https://${cleanWebsite}`);

  const labelClass =
    "text-[13.5px] font-semibold text-[#2A4263] leading-none whitespace-nowrap";
  const iconClass = "w-[15px] h-[15px] text-[#41618B] shrink-0";

  return (
    <div
      id={captureId}
      className="w-[680px] min-h-[1080px] bg-white text-[#081C3B] flex flex-col font-sans select-none mx-auto relative overflow-hidden"
    >
      {/* 1. Executive Corporate Navy Header */}
      <div className="bg-gradient-to-r from-[#081B3A] via-[#0C254E] to-[#133A70] border-b-[3px] border-[#2563A6] px-9 py-5.5 flex items-center justify-between gap-6">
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
            <h1 className="text-[26px] font-extrabold tracking-[-0.02em] text-white leading-[1.2] pb-[1px] whitespace-nowrap">
              {trimmedCompany}
            </h1>
            <span className="text-[12.5px] font-medium text-[#D1DFF2] tracking-[0.02em] mt-0.5 leading-[1.25] whitespace-nowrap">
              Official Account Invoice
            </span>
          </div>
        </div>

        <div className="border-l border-white/35 pl-5 py-0.5 flex flex-col items-end text-right shrink-0">
          <span className="text-[11.5px] font-medium tracking-[0.09em] uppercase text-[#C2D6EE] leading-tight whitespace-nowrap">
            ACCOUNT TYPE
          </span>
          <span className="text-[14px] font-extrabold tracking-[0.06em] uppercase text-white leading-tight mt-1 whitespace-nowrap">
            STUDENT ACCOUNT
          </span>
        </div>
      </div>

      {/* Watermarked Document Body */}
      <div className="relative flex-1 flex flex-col overflow-hidden bg-white">
        <InvoiceSecurityWatermark
          companyName={trimmedCompany}
          idPrefix={`wm-${captureId}`}
        />

      {/* 2. Invoice Number & Status Summary Strip */}
      <div className="relative z-10 px-9 pt-5">
        <div className="bg-[#F2F6FB]/78 border border-[#CFDCEE] border-l-[4px] border-l-[#0C254E] rounded-[7px] px-5 py-4 flex items-center justify-between gap-6">
          <div className="flex flex-col">
            <span className="text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#3B5577] leading-none">
              Invoice Number
            </span>
            <span className="text-[28px] font-black text-[#081C3B] tracking-[-0.02em] tabular-nums leading-none mt-2">
              {invoiceNumber}
            </span>
          </div>

          <div className="flex flex-col items-end text-right shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-extrabold text-[#0C254E] tracking-[0.09em] uppercase leading-none">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
              ACTIVE
            </span>
            <span className="text-[13.5px] font-semibold text-[#334B6B] tabular-nums mt-2 leading-none">
              {date}
            </span>
          </div>
        </div>
      </div>

      {/* 3. Account Information Card */}
      <div className="relative z-10 px-9 pt-5">
        <div className="rounded-[8px] border border-[#CFDCEE] overflow-hidden bg-transparent shadow-[0_1px_4px_rgba(8,28,59,0.03)]">
          <div className="bg-[#EDF3FA]/82 border-b border-[#CFDCEE] px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-[3px] h-3.5 rounded-full bg-[#0C254E]" aria-hidden="true" />
              <h2 className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#081C3B] leading-none">
                Account Information
              </h2>
            </div>
            <span className="text-[12.5px] font-bold text-[#2F4A6D] tracking-[0.02em]">
              Student Profile
            </span>
          </div>

          <div className="divide-y divide-[#E2EAF3]">
            {/* Account Holder */}
            <div className="px-5 py-[12px] bg-white/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <User className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>Account Holder</span>
              </span>
              <span className="inline-flex items-center gap-1.5 min-w-0">
                <span className="text-[14.5px] font-extrabold text-[#081C3B] leading-[1.35] truncate">
                  {name}
                </span>
                <ScallopedVerifiedBadge className="w-3.5 h-3.5 shrink-0" />
              </span>
            </div>

            {/* WhatsApp Number */}
            <div className="px-5 py-[12px] bg-[#F4F8FD]/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <Phone className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>WhatsApp Number</span>
              </span>
              <span className="text-[14px] font-bold text-[#081C3B] tabular-nums">
                {phone}
              </span>
            </div>

            {/* Student ID */}
            <div className="px-5 py-[12px] bg-white/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <IdCard className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>Student ID</span>
              </span>
              <span className="text-[14px] font-bold font-mono text-[#081C3B] tabular-nums tracking-[0.02em]">
                {cleanStudentId}
              </span>
            </div>

            {/* Email Address */}
            <div className="px-5 py-[12px] bg-[#F4F8FD]/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <Mail className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>Email Address</span>
              </span>
              <span className="text-[14px] font-bold text-[#081C3B] text-right leading-[1.35] truncate max-w-[380px]">
                {email}
              </span>
            </div>

            {/* Team Code */}
            <div className="px-5 py-[12px] bg-white/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <Hash className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>Team Code</span>
              </span>
              <span className="text-[14px] font-bold font-mono text-[#081C3B] tabular-nums tracking-[0.02em]">
                {teamCode || "N/A"}
              </span>
            </div>

            {/* Team Leader */}
            <div className="px-5 py-[12px] bg-[#F4F8FD]/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <Users className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>Team Leader</span>
              </span>
              {cleanLeaderName ? (
                <span className="text-[14px] font-bold text-[#081C3B] text-right leading-[1.35] truncate max-w-[380px]">
                  <span className="uppercase mr-1.5">TL</span>
                  {cleanLeaderName}
                </span>
              ) : (
                <span className="text-[13.5px] font-semibold text-slate-400">N/A</span>
              )}
            </div>

            {/* Team Trainer */}
            <div className="px-5 py-[12px] bg-white/52 flex items-center justify-between gap-6">
              <span className="inline-flex items-center gap-2.5 shrink-0">
                <Award className={iconClass} strokeWidth={2} aria-hidden="true" />
                <span className={labelClass}>Team Trainer</span>
              </span>
              {cleanTrainerName ? (
                <span className="text-[14px] font-bold text-[#081C3B] text-right leading-[1.35] truncate max-w-[380px]">
                  <span className="uppercase mr-1.5">TR</span>
                  {cleanTrainerName}
                </span>
              ) : (
                <span className="text-[13.5px] font-semibold text-slate-400">N/A</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Payment & Transaction Card */}
      <div className="relative z-10 px-9 pt-5">
        <div className="rounded-[8px] border border-[#CFDCEE] overflow-hidden bg-transparent shadow-[0_1px_4px_rgba(8,28,59,0.03)]">
          <div className="bg-[#EDF3FA]/82 border-b border-[#CFDCEE] px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-[3px] h-3.5 rounded-full bg-[#0C254E]" aria-hidden="true" />
              <h2 className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-[#081C3B] leading-none">
                Payment &amp; Transaction
              </h2>
            </div>
            <span className="text-[12.5px] font-bold text-[#2F4A6D] tracking-[0.02em]">
              Billing Summary
            </span>
          </div>

          <div className="divide-y divide-[#E2EAF3]">
            {[
              {
                key: "amount-paid",
                icon: <Banknote className={iconClass} strokeWidth={2} aria-hidden="true" />,
                label: "Amount Paid",
                value: (
                  <span className="inline-flex items-baseline gap-[1px] text-[15.5px] font-bold text-[#081C3B] tabular-nums text-right">
                    <span className={currencyGlyphClass}>{currencySymbol}</span>
                    <span>{formattedAmountPaid}</span>
                  </span>
                ),
              },
              {
                key: "cashback-received",
                icon: <RotateCcw className={iconClass} strokeWidth={2} aria-hidden="true" />,
                label: "Cashback Received",
                value: (
                  <span className="inline-flex items-baseline gap-[1px] text-[15.5px] font-bold text-[#146C38] tabular-nums text-right">
                    <span className={currencyGlyphClass}>{currencySymbol}</span>
                    <span>{formattedCashback}</span>
                  </span>
                ),
              },
              ...(hasDiscount
                ? [
                    {
                      key: "special-discount",
                      icon: <Tag className={iconClass} strokeWidth={2} aria-hidden="true" />,
                      label: "Special Discount",
                      value: (
                        <span className="text-[14.5px] font-extrabold text-[#146C38] tabular-nums text-right">
                          {discountPercent}% OFF
                        </span>
                      ),
                    },
                  ]
                : []),
              {
                key: "payment-method",
                icon: <Wallet className={iconClass} strokeWidth={2} aria-hidden="true" />,
                label: "Payment Method",
                value: (
                  <span className="inline-flex items-center gap-2 shrink-0">
                    <InvoicePaymentIcon method={paymentMethod} sizeClass="w-[22px] h-[22px] rounded-[5px]" />
                    <span className="text-[14px] font-extrabold text-[#081C3B]">
                      {paymentDisplayName}
                    </span>
                  </span>
                ),
              },
              {
                key: "transaction-id",
                icon: <ReceiptText className={iconClass} strokeWidth={2} aria-hidden="true" />,
                label: "Transaction ID",
                value: (
                  <span className="text-[14px] font-bold font-mono uppercase text-[#081C3B] tabular-nums tracking-[0.04em] text-right">
                    {cleanTxId}
                  </span>
                ),
              },
              {
                key: "payment-status",
                icon: <ShieldCheck className={iconClass} strokeWidth={2} aria-hidden="true" />,
                label: "Payment Status",
                value: (
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-[#146C38] leading-none">
                    <span className="w-2 h-2 rounded-full bg-[#16A34A]" aria-hidden="true" />
                    Verified
                  </span>
                ),
              },
            ].map((row, idx) => (
              <div
                key={row.key}
                className={`px-5 py-[12px] ${
                  idx % 2 === 0 ? "bg-white/52" : "bg-[#F4F8FD]/52"
                } flex items-center justify-between gap-6`}
              >
                <span className="inline-flex items-center gap-2.5 shrink-0">
                  {row.icon}
                  <span className={labelClass}>{row.label}</span>
                </span>
                {row.value}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Verification QR Code & Authorized Signature Strip */}
      <div className="relative z-10 px-9 pt-5 pb-4 mt-auto flex flex-col">
        <div className="bg-[#F6F9FC]/78 border border-[#CFDCEE] rounded-[8px] px-5 py-4.5 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="p-1.5 bg-white border border-[#C6D5E8] rounded-[6px] shrink-0 shadow-2xs">
              <QRCodeSVG value={shareLink} size={70} fgColor="#081C3B" bgColor="#FFFFFF" level="M" />
            </div>

            <div className="flex flex-col gap-1.5 text-[13px] leading-tight min-w-0">
              <span className="text-[#2A4263] font-semibold truncate">
                Verification Portal:{" "}
                <span className="font-bold text-[#081C3B]">{cleanWebsite}</span>
              </span>
              <span className="text-[#2A4263] font-semibold tabular-nums truncate">
                Invoice No:{" "}
                <span className="font-bold text-[#081C3B]">{invoiceNumber}</span>
              </span>
              <span className="text-[#2A4263] font-semibold tabular-nums truncate">
                Issued:{" "}
                <span className="font-bold text-[#081C3B]">
                  {date}, {activationTime}
                </span>
              </span>
            </div>
          </div>

          <div className="flex flex-col items-center shrink-0">
            <AdminSignatureSvg
              gradientId="formalAdminSigInk"
              className="w-[152px] h-[42px] -mb-0.5 select-none overflow-visible"
            />
            <div className="w-[168px] border-t border-[#334B6B]/75 pt-1.5">
              <span className="text-[12px] font-extrabold text-[#081C3B] tracking-[0.03em] leading-none block text-center whitespace-nowrap">
                Authorized Admin
              </span>
            </div>
          </div>
        </div>

        <p className="mt-4.5 text-[12px] font-semibold text-[#2E4668] text-center tracking-[0.01em] leading-snug">
          Official verified invoice issued as proof of payment and account activation.
        </p>
      </div>
      </div>

      {/* 6. Crisp Corporate Bottom Footer Bar */}
      <div className="bg-[#0C254E] px-9 py-4 flex items-center justify-between gap-4 text-[12px] text-[#DCE7F7] font-semibold leading-[1.35]">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Globe className="w-[14px] h-[14px] text-[#9CC0EE] shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="truncate tracking-[0.01em]">{cleanWebsite}</span>
        </span>
        <span className="truncate text-right tracking-[0.02em]">
          {trimmedCompany} E-Learning Platform
        </span>
      </div>
    </div>
  );
};
