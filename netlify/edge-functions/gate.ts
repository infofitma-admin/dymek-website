// Coming soon page for the public; the team can still preview the full site with the password. Password: Dymo
import type { Config, Context } from "@netlify/edge-functions";

const PASSWORD = "Dymo";
const COOKIE = "dymek_access";
const MAX_AGE = 60 * 60 * 24 * 30; // stay unlocked for 30 days
const PUBLIC = ["/assets/dymek-logo.webp", "/assets/dymek-mark.webp", "/assets/ill/coming-soon.webp", "/assets/favicon.png", "/favicon.ico"];

async function token(): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dymek-gate:" + PASSWORD));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function safeNext(n: string | null): string {
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}

function page(next: string, error: boolean): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Dymek | New website launching soon</title>
<meta name="description" content="Dymek's new website is launching soon. Contact us at web@dymek.com or +852 2415 3601.">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Figtree:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
html,body{height:100%}
body{font-family:Figtree,system-ui,sans-serif;color:#1B2E0A;background:#F6F8F1}
.wrap{min-height:100vh;min-height:100dvh;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:48px;align-items:center;max-width:1280px;margin:0 auto;padding:40px 48px}
.copy{max-width:520px}
.logo{height:48px;width:auto;display:block;margin-bottom:56px}
h1{font-family:Montserrat,sans-serif;font-weight:800;font-size:clamp(32px,4.2vw,52px);line-height:1.08;letter-spacing:-.03em;margin-bottom:18px;text-wrap:balance}
.lead{color:#4E5A44;font-size:18px;line-height:1.6;margin-bottom:32px}
.contact{display:flex;flex-wrap:wrap;gap:12px;margin-bottom:28px}
.contact a{display:inline-flex;align-items:center;gap:10px;height:52px;padding:0 22px;border-radius:14px;background:#fff;border:1.5px solid #D9E3CC;color:#1B2E0A;font:600 15px Figtree,sans-serif;text-decoration:none;transition:border-color .2s,background .2s}
.contact a:hover{border-color:#7BB54E}
.contact a.main{background:#1B2E0A;border-color:#1B2E0A;color:#fff}
.contact a.main:hover{background:#2C4714}
.contact svg{width:18px;height:18px;flex:none}
.offices{font-size:14px;line-height:1.7;color:#6B7661;padding-top:24px;border-top:1px solid #DDE5D2;margin-bottom:24px}
.offices b{color:#1B2E0A;font-weight:600}
details{max-width:340px}
summary{list-style:none;cursor:pointer;font-size:14px;font-weight:600;color:#5A6650;text-decoration:underline;text-underline-offset:3px;display:inline-block}
summary::-webkit-details-marker{display:none}
form{display:grid;gap:10px;margin-top:12px}
input{width:100%;height:48px;border:1.5px solid #D9E3CC;border-radius:12px;padding:0 14px;font:500 16px Figtree,sans-serif;color:#1B2E0A;background:#fff;outline:none}
input:focus{border-color:#7BB54E;box-shadow:0 0 0 4px rgba(123,181,78,.18)}
button{height:48px;border:0;border-radius:12px;background:#B7E07F;color:#1B2E0A;font:700 15px Montserrat,sans-serif;cursor:pointer}
button:hover{background:#A6D46A}
.err{color:#B3261E;font-size:14px;font-weight:500}
.photo{position:relative;height:min(78vh,720px);border-radius:28px;overflow:hidden;box-shadow:0 30px 60px -30px rgba(27,46,10,.45)}
.photo img{width:100%;height:100%;object-fit:cover;object-position:50% 45%;display:block}
.foot{margin-top:28px;font-size:13px;color:#8A9580}
@media (max-width:900px){
.wrap{grid-template-columns:1fr;gap:0;padding:24px 16px 32px;align-items:start}
.copy{display:contents}
.logo{order:-2;margin-bottom:22px;height:42px}
.photo{order:-1;height:260px;border-radius:20px;margin-bottom:28px}
.photo img{object-position:50% 52%}
.lead{font-size:16px}
.contact a{flex:1 1 100%;justify-content:center}
}
</style></head><body>
<div class="wrap">
<div class="copy">
<img class="logo" src="/assets/dymek-logo.webp" alt="Dymek Company Ltd.">
<h1>Our new website is launching soon</h1>
<p class="lead">Since 1989, Dymek has supplied semiconductor, optics and metrology equipment across Asia, with local engineers for installation, service and spare parts. Our team is ready to help while we finish the new site.</p>
<div class="contact">
<a class="main" href="mailto:web@dymek.com"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>web@dymek.com</a>
<a href="tel:+85224153601"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>+852 2415 3601</a>
</div>
<p class="offices"><b>Offices:</b> Hong Kong (head office), Beijing, Shanghai, Dongguan, Hsinchu, Penang, Singapore, Pathum Thani, Hanoi and Manila.</p>
<details${error ? " open" : ""}><summary>Team preview</summary>
<form method="post" action="/__unlock">
<input type="hidden" name="next" value="${esc(next)}">
<input type="password" name="password" placeholder="Password" aria-label="Password" autocomplete="current-password" required>
${error ? '<div class="err" role="alert">Incorrect password. Please try again.</div>' : ""}
<button type="submit">Open preview</button>
</form></details>
<div class="foot">&copy; Dymek Company Ltd.</div>
</div>
<div class="photo"><img src="/assets/ill/coming-soon.webp" alt="Engineers checking a surface measurement on an aircraft engine part" width="1000" height="1204"></div>
</div>
</body></html>`;
  return new Response(html, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "retry-after": "86400", "x-robots-tag": "noindex, nofollow" },
  });
}

export default async (req: Request, ctx: Context) => {
  const url = new URL(req.url);
  if (PUBLIC.includes(url.pathname)) return ctx.next();

  const tok = await token();

  if (url.pathname === "/__unlock" && req.method === "POST") {
    const f = await req.formData();
    const next = safeNext(String(f.get("next") || "/"));
    if (String(f.get("password") || "") === PASSWORD) {
      return new Response(null, {
        status: 303,
        headers: {
          location: next,
          "set-cookie": `${COOKIE}=${tok}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`,
          "cache-control": "no-store",
        },
      });
    }
    return page(next, true);
  }

  if (ctx.cookies.get(COOKIE) === tok) return ctx.next();
  return page(url.pathname + url.search, false);
};

export const config: Config = { path: "/*" };
