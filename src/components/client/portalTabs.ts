export type PortalTabId = "dashboard" | "workout" | "nutrition" | "progress" | "profile";

export const PORTAL_TABS: { id: PortalTabId; label: string }[] = [
  { id: "dashboard", label: "اليوم" },
  { id: "workout", label: "التمرين" },
  { id: "nutrition", label: "التغذية" },
  { id: "progress", label: "التطور" },
  { id: "profile", label: "حسابي" },
];

export function normalizeDigits(input: string): string {
  const arabicIndic = "٠١٢٣٤٥٦٧٨٩";
  const easternArabic = "۰۱۲۳۴۵٦٧٨٩";
  return input
    .replace(/[٠-٩]/g, (d) => String(arabicIndic.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(easternArabic.indexOf(d)));
}
