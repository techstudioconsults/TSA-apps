/** Public runtime settings (NEXT_PUBLIC_* are inlined at build time). */
export const config = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "",
  /** Overrides the WhatsApp help link everywhere when set (e.g. a contact page) */
  supportUrl: process.env.NEXT_PUBLIC_SUPPORT_URL ?? "",
  /** TSA's WhatsApp number in international form, digits only */
  supportWhatsApp: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP ?? "2348056713508",
} as const;

/** "+234 805 671 3508" for showing the number to people. */
export function formatWhatsApp(
  digits: string = config.supportWhatsApp,
): string {
  const d = digits.replace(/\D/g, "");
  if (d.startsWith("234") && d.length === 13)
    return `+234 ${d.slice(3, 6)} ${d.slice(6, 9)} ${d.slice(9)}`;
  return `+${d}`;
}

/** Where students go for help or to renew access: WhatsApp with a message ready to send. */
export function supportLink(message?: string): string {
  if (config.supportUrl) return config.supportUrl;
  const base = `https://wa.me/${config.supportWhatsApp.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
