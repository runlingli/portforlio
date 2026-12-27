/** index.html sets <html lang> before the app loads: the saved choice first, then the browser language. */
export const ZH = document.documentElement.lang.startsWith("zh");
export const t = <T,>(en: T, zh: T): T => (ZH ? zh : en);

/** The choice is shared with /space and /blog through the same localStorage key. */
export function switchLang() {
  try { localStorage.setItem("lang", ZH ? "en" : "zh"); } catch { /* storage may be blocked */ }
  window.location.reload();
}
