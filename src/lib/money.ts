const nf = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 2 });

export function formatMoney(cents: number, currency = "EGP"): string {
  if (cents === 0) return "مجانًا";
  const label = currency === "EGP" ? "ج.م" : currency;
  return `${nf.format(cents / 100)} ${label}`;
}

/** يحوّل نصًا مثل "150" أو "150.5" إلى قروش. يُرجع null إذا كان غير صالح. */
export function parsePounds(input: string): number | null {
  const normalized = input
    .trim()
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[٫,]/g, ".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(normalized)) return null;
  return Math.round(Number(normalized) * 100);
}
