import { defineConfig, loadEnv } from 'vite';

// Dev only: serve api/*.js serverless handlers at /api/* with .env loaded into process.env.
function apiDev() {
  return {
    name: 'api-dev',
    configureServer(server) {
      Object.assign(process.env, loadEnv(server.config.mode, process.cwd(), ''));
      server.middlewares.use(async (req, res, next) => {
        const m = /^\/api\/([a-z]+)$/.exec(req.url.split('?')[0]);
        if (!m) return next();
        let mod;
        try {
          mod = await server.ssrLoadModule(`/api/${m[1]}.js`);
        } catch {
          res.statusCode = 404;
          return res.end(JSON.stringify({ error: 'not_found' }));
        }
        try {
          await mod.default(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.end(JSON.stringify({ error: String(err.message ?? err) }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [apiDev()],
  test: {
    environment: 'node',
    include: ['src/**/*.test.js'],
    setupFiles: ['src/test/noNetwork.js'],
  },
});
