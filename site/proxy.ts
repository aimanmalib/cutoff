import { NextResponse, type NextRequest } from "next/server";
import kit from "@/kit.config.json";
import { GATE_HEADER, decide, nowFrom, tokenFrom, type LaunchSettings } from "@/lib/launch";

// Pages carry `no-transform` so a CDN in front (Cloudflare) does not inject its own analytics script into the HTML.
// no-transform also stops the CDN compressing, so the origin must compress: see deploy/route.traefik.tmpl.yaml.
const CACHE = "private, no-cache, no-store, max-age=0, must-revalidate, no-transform";
const settings = kit.site as LaunchSettings;

// Late reveal (lib/launch.ts): before site.publicAt every page is the waiting page; a preview cookie opens the rest.
// process.env is read per request (not inlined at build), so the token and the test clock come from the container.
export function proxy(request: NextRequest) {
  const env = process.env as Record<string, string | undefined>;
  const decision = decide({
    url: request.nextUrl,
    cookie: request.cookies.get(settings.previewCookie)?.value,
    now: nowFrom(env),
    token: tokenFrom(env),
    settings,
  });

  let response: NextResponse;
  if (decision.kind === "grant") {
    // Next wants an absolute URL here (a relative Location throws ERR_INVALID_URL, measured) and relativises it again
    // against nextUrl's own origin, so the visitor gets "/try", never the container's internal host.
    response = NextResponse.redirect(new URL(decision.location, request.nextUrl), 303);
    const https = request.headers.get("x-forwarded-proto") === "https" || request.nextUrl.protocol === "https:";
    response.cookies.set(settings.previewCookie, decision.cookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: https,
      path: "/",
      expires: decision.expires,
    });
  } else {
    // No rewrite: Next resolves a rewrite against an internal host name that differs between `next start -H` and the
    // render server, and then proxies the request to itself (measured: ECONNRESET). A request header is exact instead;
    // the layouts read it (lib/gate.ts). It is set on every page request, so a client cannot send its own.
    const headers = new Headers(request.headers);
    headers.set(GATE_HEADER, decision.kind);
    response = NextResponse.next({ request: { headers } });
  }
  response.headers.set("Cache-Control", CACHE);
  if (decision.kind !== "open") response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

export const config = {
  // pages only: skip Next internals and anything with a file extension (fonts, images, icons, robots.txt, og.png)
  matcher: ["/((?!_next/|.*\\..*).*)"],
};
