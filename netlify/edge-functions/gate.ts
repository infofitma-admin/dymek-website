// Coming soon page for the public; the team can still preview the full site with the password. Password: Dymo
import type { Config, Context } from "@netlify/edge-functions";

const PASSWORD = "Dymo";
const COOKIE = "dymek_access";
const MAX_AGE = 60 * 60 * 24 * 30; // stay unlocked for 30 days
const PUBLIC = ["/assets/dymek-logo.webp", "/assets/dymek-mark.webp", "/assets/mascot-present.webp", "/assets/favicon.png", "/favicon.ico"];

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
<meta name="robots" content="noindex,nofollow"><title>Dymek | New website coming soon</title>
<meta name="description" content="Dymek's new website is coming soon. Contact us at web@dymek.com or +852 2415 3601.">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Figtree:wght@400;500;600&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}
body{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:32px 16px;font-family:Figtree,system-ui,sans-serif;color:#1B2E0A;
background:radial-gradient(1200px 600px at 85% -10%,#E4F3CF 0%,transparent 60%),radial-gradient(900px 500px at -10% 110%,#EAF5DC 0%,transparent 60%),#F6F8F1}
main{width:100%;max-width:640px;text-align:center}
.logo{height:52px;width:auto;margin:0 auto 32px;display:block}
.scene{position:relative;width:min(100%,460px);margin:0 auto 28px;aspect-ratio:460/300}
.dymo{position:absolute;left:0;bottom:0;width:56%;height:auto;filter:drop-shadow(0 18px 20px rgba(27,46,10,.18))}
.sign{position:absolute;right:0;top:6%;width:46%;transform:rotate(4deg);transform-origin:left bottom}
.board{background:#FFFDF6;border:3px solid #1B2E0A;border-radius:14px;overflow:hidden;box-shadow:0 14px 28px -14px rgba(27,46,10,.45)}
.stripe{height:16px;background:repeating-linear-gradient(-45deg,#F2C230 0 12px,#1B2E0A 12px 24px)}
.board b{display:block;padding:14px 10px 16px;font:800 clamp(15px,3.6vw,21px)/1.15 Montserrat,sans-serif;letter-spacing:-.01em;text-transform:uppercase}
.post{width:8px;height:44px;margin:0 auto;background:#7A5A3A;border-radius:0 0 4px 4px}
h1{font-family:Montserrat,sans-serif;font-weight:800;font-size:clamp(28px,5vw,40px);line-height:1.12;letter-spacing:-.02em;margin-bottom:14px;text-wrap:balance}
.lead{color:#4E5A44;font-size:17px;line-height:1.6;max-width:500px;margin:0 auto 26px}
.contact{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-bottom:34px}
.contact a{display:inline-flex;align-items:center;gap:8px;height:46px;padding:0 18px;border-radius:14px;background:#fff;border:1.5px solid #D9E3CC;color:#1B2E0A;font:600 15px Figtree,sans-serif;text-decoration:none;transition:border-color .2s}
.contact a:hover{border-color:#7BB54E}
.contact a.main{background:#1B2E0A;border-color:#1B2E0A;color:#fff}
details{max-width:360px;margin:0 auto;text-align:left}
summary{list-style:none;cursor:pointer;text-align:center;font-size:14px;font-weight:600;color:#5A6650;text-decoration:underline;text-underline-offset:3px}
summary::-webkit-details-marker{display:none}
form{display:grid;gap:10px;margin-top:14px;padding:18px;background:#fff;border-radius:18px;box-shadow:0 1px 2px rgba(27,46,10,.06),0 14px 34px -18px rgba(27,46,10,.25)}
input{width:100%;height:48px;border:1.5px solid #D9E3CC;border-radius:12px;padding:0 14px;font:500 16px Figtree,sans-serif;color:#1B2E0A;background:#fff;outline:none}
input:focus{border-color:#7BB54E;box-shadow:0 0 0 4px rgba(123,181,78,.18)}
button{height:48px;border:0;border-radius:12px;background:#B7E07F;color:#1B2E0A;font:700 15px Montserrat,sans-serif;cursor:pointer}
button:hover{background:#A6D46A}
.err{color:#B3261E;font-size:14px;font-weight:500}
.foot{margin-top:34px;font-size:13px;color:#8A9580}
@media (max-width:480px){.contact a{width:100%;justify-content:center}}
</style></head><body>
<main>
<img class="logo" src="/assets/dymek-logo.webp" alt="Dymek Company Ltd.">
<div class="scene" aria-hidden="true">
<img class="dymo" src="/assets/mascot-present.webp" alt="" width="457" height="429">
<div class="sign"><div class="board"><div class="stripe"></div><b>Under construction</b><div class="stripe"></div></div><div class="post"></div></div>
</div>
<h1>Our new website is coming soon</h1>
<p class="lead">We are putting the finishing touches on the new Dymek website. In the meantime, our team is happy to help with equipment, service or a quote.</p>
<div class="contact">
<a class="main" href="mailto:web@dymek.com">Email web@dymek.com</a>
<a href="tel:+85224153601">Call +852 2415 3601</a>
</div>
<details${error ? " open" : ""}><summary>Team preview</summary>
<form method="post" action="/__unlock">
<input type="hidden" name="next" value="${esc(next)}">
<input type="password" name="password" placeholder="Password" aria-label="Password" autocomplete="current-password" required>
${error ? '<div class="err" role="alert">Incorrect password. Please try again.</div>' : ""}
<button type="submit">Open preview</button>
</form></details>
<div class="foot">&copy; Dymek Company Ltd. Since 1989.</div>
</main></body></html>`;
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
