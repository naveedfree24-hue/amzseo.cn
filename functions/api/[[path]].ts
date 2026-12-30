import { handleWebApiRequest } from '../../src/lib/server/webApiHandler.ts';

interface PagesFunctionContext {
  request: Request;
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const reqUrl = new URL(context.request.url);
  return handleWebApiRequest(context.request, reqUrl.pathname, 'cloudflare-pages-functions');
}
