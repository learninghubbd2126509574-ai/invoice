import React from "react";
import { InvoiceData } from "../types";

interface LogoProps {
  className?: string;
}

const PAYMENT_IMAGE_PATHS = {
  Bkash: "/assets/aistudio/images__2__26e22c28.png",
  Nagad: "/assets/aistudio/images__3__c9817696.jpeg",
  Rocket: "/assets/aistudio/1796807832488_d7c40b3e.jpg",
  Bank: "/assets/aistudio/images__6__388a4793.png",
  Upi: "/assets/aistudio/images__3__cac64c02.png",
  GooglePay: "/assets/aistudio/images__5__b307aa25.jpeg",
} as const;

export const BkashLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <img
      src={PAYMENT_IMAGE_PATHS.Bkash}
      alt="bKash"
      loading="eager"
      className="h-full w-auto aspect-square rounded-md object-cover shrink-0"
    />
    <span className="text-[14px] font-bold tracking-[-0.02em] text-[#E2136E] leading-none">
      bKash
    </span>
  </div>
);

export const NagadLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <img
      src={PAYMENT_IMAGE_PATHS.Nagad}
      alt="Nagad"
      loading="eager"
      className="h-full w-auto aspect-square rounded-md object-cover shrink-0"
    />
    <span className="text-[14px] font-black tracking-tight text-[#EA580C] leading-none">
      Nagad
    </span>
  </div>
);

export const RocketLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <img
      src={PAYMENT_IMAGE_PATHS.Rocket}
      alt="Rocket"
      loading="eager"
      className="h-full w-auto aspect-square rounded-md object-cover shrink-0"
    />
    <span className="text-[14px] font-extrabold text-[#8C3494] leading-none">
      Rocket
    </span>
  </div>
);

export const UpayLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1 select-none ${className}`}>
    <span className="text-[16px] font-black tracking-tight text-[#0054A6] leading-none">
      <span className="text-[#F59E0B]">u</span>pay
    </span>
  </div>
);

export const BankLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <div className="h-full aspect-square rounded-md bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
      <img
        src={PAYMENT_IMAGE_PATHS.Bank}
        alt="Bank"
        loading="eager"
        className="w-full h-full object-contain scale-125"
      />
    </div>
    <span className="text-[14px] font-extrabold text-[#1E3A8A] tracking-tight leading-none">
      Bank
    </span>
  </div>
);

export const UpiLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <img
      src={PAYMENT_IMAGE_PATHS.Upi}
      alt="UPI"
      loading="eager"
      className="h-full w-auto rounded-md object-contain border border-[#E6DFCE] shrink-0"
    />
    <span className="text-[14px] font-black text-[#334155] tracking-tight leading-none">
      UPI
    </span>
  </div>
);

export const GooglePayLogo: React.FC<LogoProps> = ({ className = "h-6" }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <div className="h-full aspect-square rounded-md bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
      <img
        src={PAYMENT_IMAGE_PATHS.GooglePay}
        alt="Google Pay"
        loading="eager"
        className="w-full h-full object-contain scale-110"
      />
    </div>
    <span className="text-[13px] font-bold text-[#3C4043] leading-none">
      Google Pay
    </span>
  </div>
);

export const PaymentMethodLogo: React.FC<{
  method: InvoiceData["paymentMethod"];
  className?: string;
}> = ({ method, className }) => {
  switch (method) {
    case "Bkash":
      return <BkashLogo className={className} />;
    case "Nagad":
      return <NagadLogo className={className} />;
    case "Rocket":
      return <RocketLogo className={className} />;
    case "Upay":
      return <UpayLogo className={className} />;
    case "Bank":
      return <BankLogo className={className} />;
    case "Upi":
      return <UpiLogo className={className} />;
    case "Google pay":
      return <GooglePayLogo className={className} />;
    default:
      return <BkashLogo className={className} />;
  }
};

export const getPaymentMethodDisplayName = (method: InvoiceData["paymentMethod"]): string => {
  switch (method) {
    case "Bkash":
      return "bKash";
    case "Nagad":
      return "Nagad";
    case "Rocket":
      return "Rocket";
    case "Upay":
      return "Upay";
    case "Bank":
      return "Bank";
    case "Upi":
      return "UPI";
    case "Google pay":
      return "Google Pay";
    default:
      return "bKash";
  }
};

export const getCurrencySymbol = (method: InvoiceData["paymentMethod"]): string =>
  method === "Upi" || method === "Google pay" ? "₹" : "৳";

export const formatCurrencyAmount = (raw: string | number): string => {
  const numeric =
    typeof raw === "number"
      ? raw
      : Number(String(raw ?? "").replace(/[^\d.]/g, ""));
  if (!Number.isFinite(numeric)) return String(raw ?? "");
  return numeric.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

/**
 * Clean Payment Brand Marks Using Official Payment Method Images for the Formal Invoice Card
 */
export const InvoicePaymentMark: React.FC<{
  method: InvoiceData["paymentMethod"];
}> = ({ method }) => {
  switch (method) {
    case "Bkash":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <img
            src={PAYMENT_IMAGE_PATHS.Bkash}
            alt="bKash"
            loading="eager"
            className="w-[28px] h-[28px] rounded-md object-cover shrink-0 shadow-2xs"
          />
          <span className="text-[18px] font-bold tracking-[-0.025em] leading-none text-[#E2136E]">
            bKash
          </span>
        </div>
      );

    case "Rocket":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <img
            src={PAYMENT_IMAGE_PATHS.Rocket}
            alt="Rocket"
            loading="eager"
            className="w-[28px] h-[28px] rounded-md object-cover shrink-0 shadow-2xs"
          />
          <span className="text-[17px] font-extrabold tracking-[0.01em] leading-none text-[#8C3494]">
            Rocket
          </span>
        </div>
      );

    case "Nagad":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <img
            src={PAYMENT_IMAGE_PATHS.Nagad}
            alt="Nagad"
            loading="eager"
            className="w-[28px] h-[28px] rounded-md object-cover shrink-0 shadow-2xs"
          />
          <span className="text-[18px] font-black tracking-[-0.02em] leading-none text-[#E64A19]">
            Nagad
          </span>
        </div>
      );

    case "Upay":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <svg viewBox="0 0 30 30" className="w-[24px] h-[24px] shrink-0" aria-hidden="true">
            <circle cx="15" cy="15" r="14" fill="#FFD400" />
            <path
              d="M9.5 9.5 V16 C9.5 19.3 11.8 21.4 15 21.4 C18.2 21.4 20.5 19.3 20.5 16 V9.5 H17.3 V15.8 C17.3 17.4 16.4 18.4 15 18.4 C13.6 18.4 12.7 17.4 12.7 15.8 V9.5 H9.5 Z"
              fill="#0054A6"
            />
            <circle cx="15" cy="7.2" r="1.9" fill="#E11D48" />
          </svg>
          <span className="text-[19px] font-black tracking-[-0.03em] leading-none text-[#0054A6]">
            upay
          </span>
        </div>
      );

    case "Bank":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <div className="w-[28px] h-[28px] rounded-md bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
            <img
              src={PAYMENT_IMAGE_PATHS.Bank}
              alt="Bank"
              loading="eager"
              className="w-full h-full object-contain scale-125"
            />
          </div>
          <span className="text-[17px] font-extrabold tracking-[-0.015em] text-[#0F172A] leading-none whitespace-nowrap">
            Bank
          </span>
        </div>
      );

    case "Upi":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <img
            src={PAYMENT_IMAGE_PATHS.Upi}
            alt="UPI"
            loading="eager"
            className="h-[26px] w-auto rounded-md object-contain border border-[#E6DFCE] shrink-0 shadow-2xs"
          />
          <span className="text-[17px] font-black tracking-tight leading-none text-[#334155]">
            UPI
          </span>
        </div>
      );

    case "Google pay":
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <div className="w-[28px] h-[28px] rounded-md bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 shadow-2xs">
            <img
              src={PAYMENT_IMAGE_PATHS.GooglePay}
              alt="Google Pay"
              loading="eager"
              className="w-full h-full object-contain scale-110"
            />
          </div>
          <span className="text-[14.5px] font-bold tracking-tight leading-none text-[#3C4043] whitespace-nowrap">
            Google Pay
          </span>
        </div>
      );

    default:
      return (
        <div className="inline-flex items-center gap-1.5 select-none h-[28px]">
          <img
            src={PAYMENT_IMAGE_PATHS.Bkash}
            alt="bKash"
            loading="eager"
            className="w-[28px] h-[28px] rounded-md object-cover shrink-0 shadow-2xs"
          />
          <span className="text-[18px] font-bold tracking-[-0.025em] leading-none text-[#E2136E]">
            bKash
          </span>
        </div>
      );
  }
};

/**
 * 40x40 Payment Method Logo Tile (replaces the generic wallet icon in Card 2)
 */
export const InvoicePaymentIcon: React.FC<{
  method: InvoiceData["paymentMethod"];
  sizeClass?: string;
}> = ({ method, sizeClass = "w-10 h-10 rounded-xl" }) => {
  switch (method) {
    case "Bkash":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-[0_2px_6px_rgba(226,19,110,0.2)] border border-[#E2136E]/20 bg-[#E2136E]`}>
          <img
            src={PAYMENT_IMAGE_PATHS.Bkash}
            alt="bKash"
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>
      );

    case "Nagad":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-[0_2px_6px_rgba(234,88,12,0.2)] border border-[#EA580C]/20 bg-[#EA580C]`}>
          <img
            src={PAYMENT_IMAGE_PATHS.Nagad}
            alt="Nagad"
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>
      );

    case "Rocket":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-[0_2px_6px_rgba(140,52,148,0.2)] border border-[#8C3494]/20 bg-[#8C3494]`}>
          <img
            src={PAYMENT_IMAGE_PATHS.Rocket}
            alt="Rocket"
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>
      );

    case "Bank":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-xs border border-slate-200 bg-white flex items-center justify-center`}>
          <img
            src={PAYMENT_IMAGE_PATHS.Bank}
            alt="Bank"
            loading="eager"
            className="w-full h-full object-contain scale-125"
          />
        </div>
      );

    case "Upi":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-xs border border-[#E6DFCE] bg-[#FAF6EC] flex items-center justify-center p-0.5`}>
          <img
            src={PAYMENT_IMAGE_PATHS.Upi}
            alt="UPI"
            loading="eager"
            className="w-full h-full object-contain"
          />
        </div>
      );

    case "Google pay":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-xs border border-slate-200 bg-white flex items-center justify-center`}>
          <img
            src={PAYMENT_IMAGE_PATHS.GooglePay}
            alt="Google Pay"
            loading="eager"
            className="w-full h-full object-contain scale-110"
          />
        </div>
      );

    case "Upay":
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-xs border border-[#F59E0B]/30 bg-[#FFD400] flex items-center justify-center p-0.5`}>
          <svg viewBox="0 0 30 30" className="w-full h-full" aria-hidden="true">
            <path
              d="M9.5 9.5 V16 C9.5 19.3 11.8 21.4 15 21.4 C18.2 21.4 20.5 19.3 20.5 16 V9.5 H17.3 V15.8 C17.3 17.4 16.4 18.4 15 18.4 C13.6 18.4 12.7 17.4 12.7 15.8 V9.5 H9.5 Z"
              fill="#0054A6"
            />
            <circle cx="15" cy="7.2" r="1.9" fill="#E11D48" />
          </svg>
        </div>
      );

    default:
      return (
        <div className={`${sizeClass} overflow-hidden shrink-0 shadow-[0_2px_6px_rgba(226,19,110,0.2)] border border-[#E2136E]/20 bg-[#E2136E]`}>
          <img
            src={PAYMENT_IMAGE_PATHS.Bkash}
            alt="bKash"
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>
      );
  }
};

export const getPaymentMethodTextClass = (method: InvoiceData["paymentMethod"]): string => {
  switch (method) {
    case "Bkash":
      return "text-[#E2136E]";
    case "Nagad":
      return "text-[#E64A19]";
    case "Rocket":
      return "text-[#8C3494]";
    case "Upay":
      return "text-[#0054A6]";
    case "Bank":
      return "text-[#0F172A]";
    case "Upi":
      return "text-[#334155]";
    case "Google pay":
      return "text-[#3C4043]";
    default:
      return "text-[#E2136E]";
  }
};

export const getPaymentMethodBorderTopClass = (method: InvoiceData["paymentMethod"]): string => {
  switch (method) {
    case "Bkash":
      return "border-t-[#E2136E]";
    case "Nagad":
      return "border-t-[#EA580C]";
    case "Rocket":
      return "border-t-[#8C3494]";
    case "Upay":
      return "border-t-[#0054A6]";
    case "Bank":
      return "border-t-[#0E2954]";
    case "Upi":
      return "border-t-[#475569]";
    case "Google pay":
      return "border-t-[#4285F4]";
    default:
      return "border-t-[#E2136E]";
  }
};
