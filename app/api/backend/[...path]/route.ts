import { NextResponse } from "next/server";

/**
 * The app's own door to the service.
 *
 * The browser only ever calls `/api/backend/*`, and this forwards that to
 * `NEXT_PUBLIC_API_URL`. The service allows a fixed list of origins while
 * this app is served from a domain and a preview URL that changes on every
 * deployment, so keeping the browser on this origin means CORS never
 * decides whether the bank works — and the service's address is not in the
 * page.
 *
 * It is a route handler, not a `rewrites()` entry in `next.config.ts`: a
 * rewrite is fixed when the app is built, so a deployment built before the
 * variable was set keeps its old answer forever and every request comes
 * back as this app's own 404. This reads the variable when the request
 * arrives, and an unset variable is a 502 with a message rather than a
 * page that looks like a missing endpoint.
 *
 * What is forwarded: method, path, query, body and the headers the service
 * reads. What is not: `host` and `connection`, which belong to this
 * deployment, and `accept-encoding`, because the body is passed through as
 * bytes rather than decoded.
 */

const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "accept-encoding",
  "content-length",
]);

function serviceUrl() {
  const configured =
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    "https://api.debrapay.com";
  return configured.replace(/\/$/, "");
}

async function forward(request: Request, path: string[]) {
  const base = serviceUrl();
  if (!base) {
    return NextResponse.json(
      {
        error: {
          code: "unconfigured",
          message:
            "This app is not pointed at a service. Set NEXT_PUBLIC_API_URL in the deployment and reload.",
        },
      },
      { status: 502 },
    );
  }

  const incoming = new URL(request.url);
  const target = `${base}/${path.map(encodeURIComponent).join("/")}${incoming.search}`;

  const headers = new Headers();
  for (const [name, value] of request.headers) {
    if (!HOP_BY_HOP.has(name.toLowerCase())) headers.set(name, value);
  }

  const method = request.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD"
      ? undefined
      : await request.arrayBuffer();

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method,
      headers,
      body,
      redirect: "manual",
      cache: "no-store",
    });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "network",
          message: "We could not reach Debrapay. Please try again.",
        },
      },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  for (const [name, value] of upstream.headers) {
    if (HOP_BY_HOP.has(name.toLowerCase())) continue;
    responseHeaders.set(name, value);
  }

  // 204 and 304 have no body, and Next rejects a body on them.
  if (upstream.status === 204 || upstream.status === 304) {
    return new NextResponse(null, {
      status: upstream.status,
      headers: responseHeaders,
    });
  }

  return new NextResponse(await upstream.arrayBuffer(), {
    status: upstream.status,
    headers: responseHeaders,
  });
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, { params }: Context) {
  return forward(request, (await params).path);
}
export async function POST(request: Request, { params }: Context) {
  return forward(request, (await params).path);
}
export async function PUT(request: Request, { params }: Context) {
  return forward(request, (await params).path);
}
export async function PATCH(request: Request, { params }: Context) {
  return forward(request, (await params).path);
}
export async function DELETE(request: Request, { params }: Context) {
  return forward(request, (await params).path);
}
export async function OPTIONS(request: Request, { params }: Context) {
  return forward(request, (await params).path);
}
