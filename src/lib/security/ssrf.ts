import dns from 'node:dns/promises';
import net from 'node:net';
import http from 'node:http';
import https from 'node:https';
import zlib from 'node:zlib';
import { AsyncLocalStorage } from 'node:async_hooks';
import { URL } from 'node:url';

export interface SelfFetchHandler {
  matches(url: URL): boolean;
  fetch(url: URL, method: 'GET' | 'HEAD', headers: Record<string, string>): Promise<Response>;
}

const selfFetchStorage = new AsyncLocalStorage<SelfFetchHandler>();

export function runWithSelfFetch<T>(handler: SelfFetchHandler, fn: () => Promise<T>): Promise<T> {
  return selfFetchStorage.run(handler, fn);
}

export function getActiveSelfFetch(): SelfFetchHandler | undefined {
  return selfFetchStorage.getStore();
}

export interface ValidatedDestination {
  url: URL;
  resolvedIp: string;
  family: 4 | 6;
  candidates: Array<{ address: string; family: 4 | 6 }>;
}

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'ip6-loopback',
  'metadata.google.internal',
  'metadata',
  '169.254.169.254',
]);

function ipv4ToInt(ip: string): number {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return 0;
  }
  return (((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]) >>> 0;
}

function inIpv4Range(ipInt: number, start: string, end: string): boolean {
  return ipInt >= ipv4ToInt(start) && ipInt <= ipv4ToInt(end);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const cleaned = ip.trim().toLowerCase();
  if (!cleaned) return true;

  // Handle IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
  if (cleaned.startsWith('::ffff:')) {
    const mapped = cleaned.slice(7);
    if (net.isIPv4(mapped)) {
      return isPrivateOrReservedIp(mapped);
    }
  }

  if (net.isIPv4(cleaned)) {
    const n = ipv4ToInt(cleaned);
    return (
      inIpv4Range(n, '0.0.0.0', '0.255.255.255') || // Current network
      inIpv4Range(n, '10.0.0.0', '10.255.255.255') || // RFC1918 private
      inIpv4Range(n, '100.64.0.0', '100.127.255.255') || // CGNAT
      inIpv4Range(n, '127.0.0.0', '127.255.255.255') || // Loopback
      inIpv4Range(n, '169.254.0.0', '169.254.255.255') || // Link-local / Cloud metadata
      inIpv4Range(n, '172.16.0.0', '172.31.255.255') || // RFC1918 private
      inIpv4Range(n, '192.0.0.0', '192.0.0.255') || // IETF protocol assignments
      inIpv4Range(n, '192.0.2.0', '192.0.2.255') || // TEST-NET-1
      inIpv4Range(n, '192.88.99.0', '192.88.99.255') || // 6to4 relay
      inIpv4Range(n, '192.168.0.0', '192.168.255.255') || // RFC1918 private
      inIpv4Range(n, '198.18.0.0', '198.19.255.255') || // Benchmarking
      inIpv4Range(n, '198.51.100.0', '198.51.100.255') || // TEST-NET-2
      inIpv4Range(n, '203.0.113.0', '203.0.113.255') || // TEST-NET-3
      inIpv4Range(n, '224.0.0.0', '255.255.255.255') // Multicast / reserved / broadcast
    );
  }

  if (net.isIPv6(cleaned)) {
    const normalized = cleaned.split('%')[0];
    if (normalized === '::' || normalized === '::1') return true;
    // Unique local fc00::/7 (fc.. or fd..)
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
    // Link-local fe80::/10 (fe8, fe9, fea, feb)
    if (/^fe[89ab]/.test(normalized)) return true;
    // Multicast ff00::/8
    if (normalized.startsWith('ff')) return true;
    // IPv4-compatible ::/96 or 64:ff9b::
    if (normalized.startsWith('::') && normalized.includes('.')) {
      const possibleV4 = normalized.slice(normalized.lastIndexOf(':') + 1);
      if (net.isIPv4(possibleV4)) return isPrivateOrReservedIp(possibleV4);
    }
    return false;
  }

  return true;
}

export function validatePublicUrlSyntax(rawInput: string): URL {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Please enter a website URL.');
  }
  if (trimmed.length > 2048) {
    throw new Error('URL exceeds maximum allowed length.');
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new Error('Invalid URL format. Please enter a valid http:// or https:// web address.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Embedded credentials in URLs are not allowed.');
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    throw new Error('Only standard web ports (80 and 443) are permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || BLOCKED_HOSTNAMES.has(host) || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Local or internal network addresses cannot be audited.');
  }

  if (net.isIP(host) && isPrivateOrReservedIp(host)) {
    throw new Error('Private or reserved IP addresses cannot be audited.');
  }

  if (!net.isIP(host) && !host.includes('.')) {
    throw new Error('Please provide a fully qualified public domain name (e.g., https://example.com).');
  }

  return parsed;
}

function isCloudflareWorkersRuntime(): boolean {
  const g = globalThis as { WebSocketPair?: unknown; navigator?: { userAgent?: string } };
  return (
    g.navigator?.userAgent === 'Cloudflare-Workers' ||
    typeof g.WebSocketPair !== 'undefined'
  );
}

async function resolveRecordsViaDoH(
  host: string,
  timeoutMs = 5000
): Promise<Array<{ address: string; family: 4 | 6 }>> {
  const queryType = async (type: 'A' | 'AAAA', family: 4 | 6) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(
        `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
        {
          headers: { Accept: 'application/dns-json' },
          signal: controller.signal,
        }
      );
      if (!res.ok) return [] as Array<{ address: string; family: 4 | 6 }>;
      const data = (await res.json()) as { Answer?: Array<{ type?: number; data?: string }> };
      const targetType = family === 4 ? 1 : 28;
      return (data.Answer ?? [])
        .filter((a) => a.type === targetType && typeof a.data === 'string' && net.isIP(a.data))
        .map((a) => ({ address: String(a.data), family }));
    } catch {
      return [] as Array<{ address: string; family: 4 | 6 }>;
    } finally {
      clearTimeout(timer);
    }
  };

  const [v4, v6] = await Promise.all([queryType('A', 4), queryType('AAAA', 6)]);
  return [...v4, ...v6];
}

export async function resolveAndValidateDestination(rawOrUrl: string | URL): Promise<ValidatedDestination> {
  const parsed = typeof rawOrUrl === 'string' ? validatePublicUrlSyntax(rawOrUrl) : validatePublicUrlSyntax(rawOrUrl.toString());
  const host = parsed.hostname.toLowerCase();

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Target IP address resolves to a restricted network range.');
    }
    const fam: 4 | 6 = net.isIPv6(host) ? 6 : 4;
    return {
      url: parsed,
      resolvedIp: host,
      family: fam,
      candidates: [{ address: host, family: fam }],
    };
  }

  const selfFetch = getActiveSelfFetch();
  if (selfFetch && selfFetch.matches(parsed)) {
    return {
      url: parsed,
      resolvedIp: 'self-assets',
      family: 4,
      candidates: [],
    };
  }

  let records: Array<{ address: string; family: number }>;
  if (isCloudflareWorkersRuntime()) {
    records = await resolveRecordsViaDoH(host);
    if (!records.length) {
      throw new Error(`Could not resolve DNS for domain "${host}". Verify the domain exists and is publicly reachable.`);
    }
  } else {
    try {
      records = await dns.lookup(host, { all: true, verbatim: true });
    } catch {
      throw new Error(`Could not resolve DNS for domain "${host}". Verify the domain exists and is publicly reachable.`);
    }
  }

  if (!records || records.length === 0) {
    throw new Error(`No public IP records found for "${host}".`);
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('Domain resolves to a private, loopback, or reserved IP address and was blocked.');
    }
  }

  const ordered = [
    ...records.filter((r) => r.family === 4),
    ...records.filter((r) => r.family === 6),
  ].map((r) => ({ address: r.address, family: (r.family === 6 ? 6 : 4) as 4 | 6 }));

  const primary = ordered[0];
  return {
    url: parsed,
    resolvedIp: primary.address,
    family: primary.family,
    candidates: ordered,
  };
}

export interface SafeFetchOptions {
  method?: 'GET' | 'HEAD';
  timeoutMs?: number;
  maxBytes?: number;
  truncateOnMaxBytes?: boolean;
  maxRedirects?: number;
  allowedContentTypes?: string[];
  acceptHeader?: string;
  userAgent?: string;
}

export interface SafeFetchResponse {
  finalUrl: string;
  status: number;
  headers: Record<string, string>;
  contentType: string;
  bodyText: string;
  byteLength: number;
  redirects: Array<{ url: string; status: number }>;
  responseTimeMs: number;
}

function decodeCompressedBuffer(raw: Buffer, contentEncoding?: string): Buffer {
  const enc = (contentEncoding ?? '').toLowerCase().trim();
  try {
    if (enc.includes('gzip') || (raw.length >= 2 && raw[0] === 0x1f && raw[1] === 0x8b)) {
      return zlib.gunzipSync(raw);
    }
    if (enc.includes('br')) {
      return zlib.brotliDecompressSync(raw);
    }
    if (enc.includes('deflate')) {
      return zlib.inflateSync(raw);
    }
  } catch {
    // Return raw buffer if server declared encoding inaccurately
  }
  return raw;
}

export function createPinnedLookup(candidate: { address: string; family: 4 | 6 }) {
  return (
    _hostname: string,
    optsOrCb: unknown,
    maybeCb?: (...args: unknown[]) => void
  ) => {
    const cb = (typeof optsOrCb === 'function' ? optsOrCb : maybeCb) as
      | ((err: NodeJS.ErrnoException | null, address: unknown, family?: number) => void)
      | undefined;
    if (!cb) return;

    const wantsAll =
      typeof optsOrCb === 'object' &&
      optsOrCb !== null &&
      Boolean((optsOrCb as { all?: boolean }).all);

    if (wantsAll) {
      cb(null, [{ address: candidate.address, family: candidate.family }]);
      return;
    }

    cb(null, candidate.address, candidate.family);
  };
}

function executePinnedRequestOnce(
  dest: ValidatedDestination,
  candidate: { address: string; family: 4 | 6 },
  method: 'GET' | 'HEAD',
  timeoutMs: number,
  maxBytes: number,
  acceptHeader: string,
  userAgent: string,
  isBrowserRetry = false,
  truncateOnMaxBytes = false
): Promise<{ status: number; headers: Record<string, string>; buffer: Buffer }> {
  return new Promise((resolve, reject) => {
    const isHttps = dest.url.protocol === 'https:';
    const port = dest.url.port ? Number(dest.url.port) : isHttps ? 443 : 80;
    const pathAndQuery = `${dest.url.pathname || '/'}${dest.url.search || ''}`;

    const headers: Record<string, string> = {
      Host: dest.url.host,
      'User-Agent': userAgent,
      Accept: acceptHeader,
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      Connection: 'close',
    };
    if (isBrowserRetry) {
      headers['Upgrade-Insecure-Requests'] = '1';
      headers['Cache-Control'] = 'no-cache';
      headers['Sec-Fetch-Dest'] = 'document';
      headers['Sec-Fetch-Mode'] = 'navigate';
      headers['Sec-Fetch-Site'] = 'none';
    }

    const requestOptions: https.RequestOptions = {
      protocol: dest.url.protocol,
      hostname: dest.url.hostname,
      port,
      path: pathAndQuery,
      method,
      timeout: timeoutMs,
      agent: false,
      family: candidate.family,
      ...(isHttps && !net.isIP(dest.url.hostname) ? { servername: dest.url.hostname } : {}),
      headers,
      // Pin the already-validated IP address to prevent DNS rebinding (TOCTOU)
      lookup: createPinnedLookup(candidate) as https.RequestOptions['lookup'],
    };

    const transport = isHttps ? https : http;
    const req = transport.request(requestOptions, (res) => {
      const status = res.statusCode ?? 0;
      const normalizedHeaders: Record<string, string> = {};
      for (const [k, v] of Object.entries(res.headers)) {
        if (typeof v === 'string') {
          normalizedHeaders[k.toLowerCase()] = v;
        } else if (Array.isArray(v)) {
          normalizedHeaders[k.toLowerCase()] = v.join(', ');
        }
      }

      if (method === 'HEAD' || (status >= 300 && status < 400)) {
        res.resume();
        resolve({ status, headers: normalizedHeaders, buffer: Buffer.alloc(0) });
        return;
      }

      const chunks: Buffer[] = [];
      let totalBytes = 0;
      let settled = false;

      res.on('data', (chunk: Buffer) => {
        if (settled) return;
        totalBytes += chunk.length;
        if (totalBytes > maxBytes) {
          settled = true;
          if (truncateOnMaxBytes) {
            const overflow = totalBytes - maxBytes;
            const keep = chunk.length - overflow;
            if (keep > 0) chunks.push(chunk.subarray(0, keep));
            const rawBuf = Buffer.concat(chunks);
            const decoded = decodeCompressedBuffer(rawBuf, normalizedHeaders['content-encoding']);
            req.destroy();
            resolve({
              status,
              headers: normalizedHeaders,
              buffer: decoded,
            });
            return;
          }
          req.destroy(new Error(`Response exceeded maximum allowed size of ${Math.round(maxBytes / 1024)} KB.`));
          return;
        }
        chunks.push(chunk);
      });

      res.on('end', () => {
        if (!settled) {
          settled = true;
          const rawBuf = Buffer.concat(chunks);
          const decoded = decodeCompressedBuffer(rawBuf, normalizedHeaders['content-encoding']);
          resolve({
            status,
            headers: normalizedHeaders,
            buffer: decoded,
          });
        }
      });

      res.on('error', (err) => {
        if (!settled) {
          settled = true;
          reject(err);
        }
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error(`Request timed out after ${timeoutMs}ms.`));
    });

    req.on('error', (err) => {
      reject(err);
    });

    req.end();
  });
}

async function executeWorkersFetchOnce(
  dest: ValidatedDestination,
  method: 'GET' | 'HEAD',
  timeoutMs: number,
  maxBytes: number,
  acceptHeader: string,
  userAgent: string,
  isBrowserRetry = false,
  truncateOnMaxBytes = false
): Promise<{ status: number; headers: Record<string, string>; buffer: Buffer }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = {
    'User-Agent': userAgent,
    Accept: acceptHeader,
    'Accept-Language': 'en-US,en;q=0.9',
  };
  if (isBrowserRetry) {
    headers['Upgrade-Insecure-Requests'] = '1';
    headers['Cache-Control'] = 'no-cache';
    headers['Sec-Fetch-Dest'] = 'document';
    headers['Sec-Fetch-Mode'] = 'navigate';
    headers['Sec-Fetch-Site'] = 'none';
  }

  try {
    const selfFetch = getActiveSelfFetch();
    const res =
      selfFetch && selfFetch.matches(dest.url)
        ? await selfFetch.fetch(dest.url, method, headers)
        : await fetch(dest.url.toString(), {
            method,
            redirect: 'manual',
            headers,
            signal: controller.signal,
          });

    const normalizedHeaders: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      normalizedHeaders[key.toLowerCase()] = value;
    });

    if (method === 'HEAD' || (res.status >= 300 && res.status < 400) || !res.body) {
      return { status: res.status, headers: normalizedHeaders, buffer: Buffer.alloc(0) };
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        if (truncateOnMaxBytes) {
          const overflow = totalBytes - maxBytes;
          const keep = value.byteLength - overflow;
          if (keep > 0) chunks.push(value.subarray(0, keep));
          await reader.cancel().catch(() => undefined);
          break;
        }
        await reader.cancel().catch(() => undefined);
        throw new Error(`Response exceeded maximum allowed size of ${Math.round(maxBytes / 1024)} KB.`);
      }
      chunks.push(value);
    }

    const merged = Buffer.concat(chunks.map((c) => Buffer.from(c.buffer, c.byteOffset, c.byteLength)));
    return { status: res.status, headers: normalizedHeaders, buffer: merged };
  } finally {
    clearTimeout(timer);
  }
}

async function executePinnedRequest(
  dest: ValidatedDestination,
  method: 'GET' | 'HEAD',
  timeoutMs: number,
  maxBytes: number,
  acceptHeader: string,
  truncateOnMaxBytes = false,
  customUserAgent?: string
): Promise<{ status: number; headers: Record<string, string>; buffer: Buffer }> {
  const defaultUa = customUserAgent || 'Mozilla/5.0 (compatible; naviseo.org-Inspector/1.0; +https://naviseo.org)';
  const browserUa =
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

  if (isCloudflareWorkersRuntime()) {
    const res = await executeWorkersFetchOnce(
      dest,
      method,
      timeoutMs,
      maxBytes,
      acceptHeader,
      defaultUa,
      false,
      truncateOnMaxBytes
    );
    if (res.status === 403 || res.status === 406 || res.status === 429 || res.status === 503) {
      try {
        return await executeWorkersFetchOnce(
          dest,
          method,
          timeoutMs,
          maxBytes,
          acceptHeader,
          browserUa,
          true,
          truncateOnMaxBytes
        );
      } catch {
        return res;
      }
    }
    return res;
  }

  let lastErr: unknown = null;
  const maxTry = Math.min(2, dest.candidates.length);

  for (let i = 0; i < maxTry; i++) {
    const candidate = dest.candidates[i];
    try {
      const res = await executePinnedRequestOnce(
        dest,
        candidate,
        method,
        timeoutMs,
        maxBytes,
        acceptHeader,
        defaultUa,
        false,
        truncateOnMaxBytes
      );
      if (res.status === 403 || res.status === 406 || res.status === 429 || res.status === 503) {
        try {
          return await executePinnedRequestOnce(
            dest,
            candidate,
            method,
            timeoutMs,
            maxBytes,
            acceptHeader,
            browserUa,
            true,
            truncateOnMaxBytes
          );
        } catch {
          return res;
        }
      }
      return res;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('Failed to connect to target host.');
}

export async function safePublicFetch(
  targetUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResponse> {
  const {
    method = 'GET',
    timeoutMs = 10000,
    maxBytes = 3 * 1024 * 1024,
    truncateOnMaxBytes = false,
    maxRedirects = 5,
    allowedContentTypes,
    acceptHeader = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    userAgent,
  } = options;

  const startedAt = Date.now();
  const redirects: Array<{ url: string; status: number }> = [];
  let currentUrl = validatePublicUrlSyntax(targetUrl).toString();

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const dest = await resolveAndValidateDestination(currentUrl);
    const res = await executePinnedRequest(dest, method, timeoutMs, maxBytes, acceptHeader, truncateOnMaxBytes, userAgent);

    if (res.status >= 300 && res.status < 400 && res.headers.location) {
      if (hop === maxRedirects) {
        throw new Error(`Exceeded maximum redirect limit (${maxRedirects}).`);
      }
      const nextUrlObj = new URL(res.headers.location, dest.url);
      redirects.push({ url: currentUrl, status: res.status });
      currentUrl = validatePublicUrlSyntax(nextUrlObj.toString()).toString();
      continue;
    }

    const contentType = (res.headers['content-type'] ?? '').toLowerCase();
    if (allowedContentTypes && allowedContentTypes.length > 0 && method !== 'HEAD') {
      const matches = allowedContentTypes.some((allowed) => contentType.includes(allowed));
      if (contentType && !matches) {
        throw new Error(`Unsupported content type "${contentType.split(';')[0]}". Expected ${allowedContentTypes.join(' or ')}.`);
      }
    }

    return {
      finalUrl: dest.url.toString(),
      status: res.status,
      headers: res.headers,
      contentType,
      bodyText: res.buffer.toString('utf8'),
      byteLength: res.buffer.length,
      redirects,
      responseTimeMs: Date.now() - startedAt,
    };
  }

  throw new Error('Redirect resolution failed.');
}
