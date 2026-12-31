import { handleWebApiRequest, type WebApiEnv } from './lib/server/webApiHandler.ts';
import { runWithSelfFetch, type SelfFetchHandler } from './lib/security/ssrf.ts';

interface StaticAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv extends WebApiEnv {
  ASSETS: StaticAssetsBinding;
}

function normalizeHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, '');
}

function createSelfFetchHandler(reqUrl: URL, assets: StaticAssetsBinding): SelfFetchHandler {
  const selfHosts = new Set<string>([normalizeHost(reqUrl.hostname), 'naviseo.org']);

  return {
    matches(url: URL): boolean {
      return selfHosts.has(normalizeHost(url.hostname));
    },
    async fetch(url: URL, method: 'GET' | 'HEAD', headers: Record<string, string>): Promise<Response> {
      // Simulate Cloudflare Always Use HTTPS for plain http:// self-checks.
      if (url.protocol === 'http:') {
        const httpsTarget = `https://${url.host}${url.pathname}${url.search}`;
        return new Response(null, {
          status: 301,
          headers: { Location: httpsTarget },
        });
      }

      // Fetch directly from the Worker's Static Assets binding to avoid HTTP 522 self-fetch loops.
      const assetUrl = `https://${reqUrl.host}${url.pathname}${url.search}`;
      const assetHeaders = new Headers();
      if (headers['User-Agent']) assetHeaders.set('User-Agent', headers['User-Agent']);
      if (headers['Accept']) assetHeaders.set('Accept', headers['Accept']);
      if (headers['Accept-Language']) assetHeaders.set('Accept-Language', headers['Accept-Language']);

      const assetRes = await assets.fetch(
        new Request(assetUrl, {
          method,
          headers: assetHeaders,
          redirect: 'manual',
        })
      );

      // Keep redirect Location headers anchored to the audited origin (e.g., https://naviseo.org).
      if (assetRes.status >= 300 && assetRes.status < 400) {
        const location = assetRes.headers.get('location');
        if (location) {
          const rewritten = new Headers(assetRes.headers);
          try {
            const locUrl = new URL(location, assetUrl);
            if (normalizeHost(locUrl.hostname) === normalizeHost(reqUrl.hostname)) {
              rewritten.set('location', `${url.origin}${locUrl.pathname}${locUrl.search}${locUrl.hash}`);
            }
          } catch {
            // keep original relative location
          }
          return new Response(null, { status: assetRes.status, headers: rewritten });
        }
      }

      return assetRes;
    },
  };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const reqUrl = new URL(request.url);

    if (reqUrl.pathname.startsWith('/api/')) {
      const selfFetch = createSelfFetchHandler(reqUrl, env.ASSETS);
      return runWithSelfFetch(selfFetch, () =>
        handleWebApiRequest(request, reqUrl.pathname, 'cloudflare-worker', {
          ...env,
          selfFetch,
        })
      );
    }

    return env.ASSETS.fetch(request);
  },
};
