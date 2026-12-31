import { handleWebApiRequest, type WebApiEnv } from './lib/server/webApiHandler.ts';

interface StaticAssetsBinding {
  fetch(request: Request): Promise<Response>;
}

interface WorkerEnv extends WebApiEnv {
  ASSETS: StaticAssetsBinding;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const reqUrl = new URL(request.url);

    if (reqUrl.pathname.startsWith('/api/')) {
      return handleWebApiRequest(request, reqUrl.pathname, 'cloudflare-worker', env);
    }

    return env.ASSETS.fetch(request);
  },
};
