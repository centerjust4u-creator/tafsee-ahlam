const df = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Cairo",
});
const dOnly = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long", timeZone: "Africa/Cairo" });

export const formatDateTime = (d: Date) => df.format(d);
export const formatDate = (d: Date) => dOnly.format(d);
