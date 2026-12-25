import React, { useState, useEffect, useCallback } from "react";
import { ShieldCheck, Delete } from "lucide-react";

interface PinLockScreenProps {
  onUnlock: () => void;
}

const REQUIRED_PIN = "4012";
const PIN_LENGTH = 4;

const KEYPAD_ROWS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
] as const;

export const PinLockScreen: React.FC<PinLockScreenProps> = ({ onUnlock }) => {
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const handleDigit = useCallback(
    (digit: string) => {
      setError(false);
      setPin((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = prev + digit;
        if (next.length === PIN_LENGTH) {
          if (next === REQUIRED_PIN) {
            setTimeout(() => onUnlock(), 80);
          } else {
            setError(true);
            setTimeout(() => {
              setPin("");
            }, 420);
          }
        }
        return next;
      });
    },
    [onUnlock]
  );

  const handleBackspace = useCallback(() => {
    setError(false);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setError(false);
    setPin("");
  }, []);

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

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-4 font-sans select-none">
      <div className="w-full max-w-[330px] bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-[0_14px_38px_rgba(14,41,84,0.08)] flex flex-col items-center">
        {/* Compact Brand Mark */}
        <div className="w-12 h-12 rounded-2xl bg-[#0E2954] text-white flex items-center justify-center mb-3.5 shadow-sm">
          <ShieldCheck className="w-6 h-6" />
        </div>

        <h1 className="text-base font-bold text-slate-900 tracking-tight">
          Unity Invoice Studio
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          লগইন করতে ৪ ডিজিটের পিন দিন
        </p>

        {/* 4-Digit PIN Indicators */}
        <div
          className={`flex items-center justify-center gap-4 mt-6 mb-2 ${
            error ? "animate-pin-shake" : ""
          }`}
          aria-label="PIN progress"
        >
          {Array.from({ length: PIN_LENGTH }).map((_, index) => {
            const filled = index < pin.length;
            return (
              <span
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-150 border-2 ${
                  error
                    ? "bg-red-500 border-red-500 scale-105"
                    : filled
                    ? "bg-[#0E2954] border-[#0E2954] scale-110"
                    : "bg-slate-100 border-slate-300"
                }`}
              />
            );
          })}
        </div>

        <div className="h-5 flex items-center justify-center mb-4">
          {error && (
            <span className="text-xs font-semibold text-red-600">
              ভুল পিন, আবার চেষ্টা করুন
            </span>
          )}
        </div>

        {/* Calculator-Style Numeric Keypad (1-9, then 0) */}
        <div className="w-full grid grid-cols-3 gap-3">
          {KEYPAD_ROWS.flat().map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-[#0E2954] active:text-white border border-slate-200 text-xl font-bold text-slate-900 tabular-nums transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer"
            >
              {digit}
            </button>
          ))}

          {/* Clear Button */}
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear PIN"
            className="h-14 rounded-2xl bg-white hover:bg-red-50 active:bg-red-100 border border-slate-200 hover:border-red-200 text-sm font-bold text-slate-600 hover:text-red-600 transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer"
          >
            C
          </button>

          {/* Zero Button */}
          <button
            type="button"
            onClick={() => handleDigit("0")}
            className="h-14 rounded-2xl bg-slate-50 hover:bg-slate-100 active:bg-[#0E2954] active:text-white border border-slate-200 text-xl font-bold text-slate-900 tabular-nums transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer"
          >
            0
          </button>

          {/* Backspace Button */}
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-14 rounded-2xl bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-200 text-slate-700 transition-all duration-100 active:scale-95 flex items-center justify-center cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
