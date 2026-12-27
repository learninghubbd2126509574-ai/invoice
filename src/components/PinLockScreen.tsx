import React, { useState, useEffect, useCallback } from "react";
import { ShieldCheck, Delete, RefreshCw } from "lucide-react";
import { secureApiFetch, isJsonResponse } from "../utils/security";
import { loginPinStatic, setupPinStatic } from "../utils/pinAuth";

interface PinLockScreenProps {
  onUnlock: (usedStaticMode?: boolean) => void;
  initialNeedsSetup?: boolean;
  isStaticHosting?: boolean;
}

const PIN_LENGTH = 4;

const KEYPAD_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
] as const;

type SetupStep = "create" | "confirm";

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  onUnlock,
  initialNeedsSetup = false,
  isStaticHosting = false,
}) => {
  const [needsSetup, setNeedsSetup] = useState<boolean>(initialNeedsSetup);
  const [setupStep, setSetupStep] = useState<SetupStep>("create");
  const [pendingSetupPin, setPendingSetupPin] = useState("");
  const [pin, setPin] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setNeedsSetup(initialNeedsSetup);
    setSetupStep("create");
    setPendingSetupPin("");
    setPin("");
    setErrorMessage(null);
  }, [initialNeedsSetup]);

  const showErrorAndReset = useCallback((message: string) => {
    setErrorMessage(message);
    setTimeout(() => {
      setPin("");
    }, 420);
  }, []);

  const submitStaticSetup = useCallback(
    async (enteredPin: string) => {
      try {
        const result = await setupPinStatic(enteredPin);
        if (result.ok) {
          onUnlock(true);
          return;
        }
        if (result.conflict) {
          setNeedsSetup(false);
          setSetupStep("create");
          setPendingSetupPin("");
        }
        showErrorAndReset(result.error || "পিন সেট করা যায়নি");
      } catch {
        showErrorAndReset("ডাটাবেজের সাথে সংযোগ ব্যর্থ হয়েছে");
      }
    },
    [onUnlock, showErrorAndReset]
  );

  const submitStaticLogin = useCallback(
    async (enteredPin: string) => {
      try {
        const result = await loginPinStatic(enteredPin);
        if (result.ok) {
          onUnlock(true);
          return;
        }
        if (result.needsSetup) {
          setNeedsSetup(true);
          setSetupStep("create");
          setPendingSetupPin("");
        }
        showErrorAndReset(result.error || "ভুল পিন, আবার চেষ্টা করুন");
      } catch {
        showErrorAndReset("ডাটাবেজের সাথে সংযোগ ব্যর্থ হয়েছে");
      }
    },
    [onUnlock, showErrorAndReset]
  );

  const submitPin = useCallback(
    async (enteredPin: string) => {
      if (isSubmitting) return;

      if (needsSetup) {
        if (setupStep === "create") {
          setPendingSetupPin(enteredPin);
          setSetupStep("confirm");
          setPin("");
          setErrorMessage(null);
          return;
        }

        if (enteredPin !== pendingSetupPin) {
          setSetupStep("create");
          setPendingSetupPin("");
          showErrorAndReset("পিন মেলেনি, আবার নতুন পিন দিন");
          return;
        }

        setIsSubmitting(true);
        try {
          if (isStaticHosting) {
            await submitStaticSetup(enteredPin);
            return;
          }

          const res = await secureApiFetch("/api/auth/setup", {
            method: "POST",
            body: JSON.stringify({ pin: enteredPin }),
          });

          if (!isJsonResponse(res) || res.status === 404 || res.status === 405) {
            await submitStaticSetup(enteredPin);
            return;
          }

          const data = await res.json();
          if (res.ok && data?.authenticated) {
            onUnlock(false);
            return;
          }
          if (res.status === 409) {
            setNeedsSetup(false);
            setSetupStep("create");
            setPendingSetupPin("");
          }
          showErrorAndReset(data?.error || "পিন সেট করা যায়নি");
        } catch {
          await submitStaticSetup(enteredPin);
        } finally {
          setIsSubmitting(false);
        }
        return;
      }

      setIsSubmitting(true);
      try {
        if (isStaticHosting) {
          await submitStaticLogin(enteredPin);
          return;
        }

        const res = await secureApiFetch("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ pin: enteredPin }),
        });

        // Static deployments (e.g., Vercel SPA rewrite) return index.html instead of JSON
        if (!isJsonResponse(res) || res.status === 404 || res.status === 405) {
          await submitStaticLogin(enteredPin);
          return;
        }

        const data = await res.json();
        if (res.ok && data?.authenticated) {
          onUnlock(false);
          return;
        }
        if (data?.needsSetup) {
          setNeedsSetup(true);
          setSetupStep("create");
          setPendingSetupPin("");
          showErrorAndReset(data?.error || "আগে নতুন ৪ ডিজিটের পিন সেট করুন");
          return;
        }
        showErrorAndReset(data?.error || "ভুল পিন, আবার চেষ্টা করুন");
      } catch {
        await submitStaticLogin(enteredPin);
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      isSubmitting,
      needsSetup,
      setupStep,
      pendingSetupPin,
      isStaticHosting,
      onUnlock,
      showErrorAndReset,
      submitStaticSetup,
      submitStaticLogin,
    ]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (isSubmitting) return;
      setErrorMessage(null);
      setPin((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = prev + digit;
        if (next.length === PIN_LENGTH) {
          void submitPin(next);
        }
        return next;
      });
    },
    [isSubmitting, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setPin((prev) => prev.slice(0, -1));
  }, [isSubmitting]);

  const handleClear = useCallback(() => {
    if (isSubmitting) return;
    setErrorMessage(null);
    setPin("");
  }, [isSubmitting]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Escape" || e.key.toLowerCase() === "c") {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDigit, handleBackspace, handleClear]);

  const subtitle = needsSetup
    ? setupStep === "create"
      ? "নতুন ৪ ডিজিটের অ্যাডমিন পিন সেট করুন"
      : "নিশ্চিত করতে পিনটি আবার দিন"
    : "লগইন করতে ৪ ডিজিটের পিন দিন";

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 font-sans select-none">
      <div className="w-full max-w-[330px] bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-[0_14px_38px_rgba(14,41,84,0.08)] flex flex-col items-center">
        {/* Compact Brand Mark */}
        <div className="w-12 h-12 rounded-2xl bg-[#0E2954] text-white flex items-center justify-center mb-3.5 shadow-sm">
          {isSubmitting ? (
            <RefreshCw className="w-6 h-6 animate-spin" />
          ) : (
            <ShieldCheck className="w-6 h-6" />
          )}
        </div>

        <h1 className="text-base font-bold text-slate-900 tracking-tight">
          Unity Invoice Studio
        </h1>
        <p className="text-xs text-slate-500 mt-1 text-center">{subtitle}</p>

        {/* 4-Digit PIN Indicators */}
        <div
          className={`flex items-center justify-center gap-4 mt-6 mb-2 ${
            errorMessage ? "animate-pin-shake" : ""
          }`}
          aria-label="PIN progress"
        >
          {Array.from({ length: PIN_LENGTH }).map((_, index) => {
            const filled = index < pin.length;
            return (
              <span
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-150 border-2 ${
                  errorMessage
                    ? "bg-red-500 border-red-500 scale-105"
                    : filled
                    ? "bg-[#0E2954] border-[#0E2954] scale-110"
                    : "bg-slate-100 border-slate-300"
                }`}
              />
            );
          })}
        </div>

        <div className="min-h-[20px] flex items-center justify-center mb-4 px-2 text-center">
          {errorMessage && (
            <span className="text-xs font-semibold text-red-600 leading-tight">
              {errorMessage}
            </span>
          )}
        </div>

        {/* Calculator-Style Numeric Keypad (1-9, then 0) */}
        <div className="w-full grid grid-cols-3 gap-3">
          {KEYPAD_ROWS.flat().map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={isSubmitting}
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-[#0E2954] active:text-white border border-slate-200 text-xl font-bold text-slate-900 tabular-nums transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer disabled:opacity-60"
            >
              {digit}
            </button>
          ))}

          {/* Clear Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleClear}
            aria-label="Clear PIN"
            className="h-14 rounded-2xl bg-white hover:bg-red-50 active:bg-red-100 border border-slate-200 hover:border-red-200 text-sm font-bold text-slate-600 hover:text-red-600 transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer disabled:opacity-60"
          >
            C
          </button>

          {/* Zero Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => handleDigit("0")}
            className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-[#0E2954] active:text-white border border-slate-200 text-xl font-bold text-slate-900 tabular-nums transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer disabled:opacity-60"
          >
            0
          </button>

          {/* Backspace Button */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-14 rounded-2xl bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-slate-700 transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer disabled:opacity-60"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
