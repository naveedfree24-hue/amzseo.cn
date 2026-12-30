import { handleWebApiRequest, type WebApiEnv } from '../../src/lib/server/webApiHandler.ts';

interface PagesFunctionContext {
  request: Request;
  env?: WebApiEnv;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const reqUrl = new URL(context.request.url);
  return handleWebApiRequest(context.request, reqUrl.pathname, 'cloudflare-pages-functions', context.env);
}
