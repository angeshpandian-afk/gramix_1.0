export function resolveWorkingPortalUrl(url?: string | null): string {
  const raw = (url || "").trim();
  const low = raw.toLowerCase();
  if (!raw) return "https://www.myscheme.gov.in/";
  if (low.includes("ssp.tn.gov.in")) return "https://tndce.tn.gov.in/Home/scholarship_cms";
  if (low.includes("bcmbcmw.tn.gov.in")) return "https://www.tn.gov.in/";
  if (low.includes("pmkisan.gov.in")) return "https://www.myscheme.gov.in/";
  if (low.includes("vidyalakshmi.co.in")) return "https://pmvidyalaxmi.co.in/";
  if (low.includes("naanmudhalvan.tn.gov.in") || low.includes("tnvelaivaaippu.gov.in")) {
    return "https://www.tn.gov.in/";
  }
  return raw;
}

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");

async function fetchWithTimeout(url: string, options: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const targetUrl = `${API_BASE}${normalizedPath}`;
  const reqOpts: RequestInit = { ...options, headers };

  let res: Response | null = null;
  let lastErr: unknown = null;

  // Retry once automatically to handle Render free-tier cold starts (wake-up)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetchWithTimeout(targetUrl, reqOpts, 45000);
      if (res.status >= 502 && res.status <= 504 && attempt === 0) {
        await new Promise((r) => setTimeout(r, 2000));
        continue;
      }
      break;
    } catch (err) {
      lastErr = err;
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
    }
  }

  if (!res) {
    throw new Error(
      lastErr instanceof Error
        ? `Unable to reach backend API (${lastErr.message}). If using Render free tier, wait 30s and refresh.`
        : "Unable to reach backend API."
    );
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      detail = errData.detail || errData.message || detail;
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}
