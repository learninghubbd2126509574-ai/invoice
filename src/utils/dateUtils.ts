export const getTodayFormattedDate = (): string => {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = { year: "numeric", month: "long", day: "numeric" };
  return now.toLocaleDateString("en-US", options); // e.g. "August 19, 2026"
};

export const getFormattedActivationTime = (isoTimestamp?: string): string => {
  const parsed = isoTimestamp ? new Date(isoTimestamp) : new Date();
  const dateObj = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  return dateObj.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }); // e.g. "12:50 AM"
};
