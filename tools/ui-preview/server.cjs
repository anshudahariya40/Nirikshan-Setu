const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const sources = new Set([
  'js/pages/home.js', 'js/pages/reports.js', 'js/pages/operations.js', 'js/pages/role-workspace.js', 'js/pages/settings.js', 'js/pages/directory.js',
  'js/components/workspace-shell.js', 'js/components/voice-assistant.js', 'js/components/navigation.js',
  'js/components/app-header.js', 'js/components/feedback.js', 'js/components/civic-presentation.js',
  'js/services/report-schema.js', 'js/services/registration-schema.js', 'js/utils/dom.js', 'js/locales/en.js', 'js/locales/hi.js'
]);
const css = new Set(['variables.css', 'global.css', 'components.css', 'layout.css', 'responsive.css']);
const mime = { '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.html':'text/html; charset=utf-8', '.svg':'image/svg+xml', '.jpeg':'image/jpeg', '.png':'image/png' };
const stateStub = `import en from '../locales/en.js'; import hi from '../locales/hi.js';
export function translate(key, language='en') { return ({en,hi})[language]?.[key] ?? en[key] ?? key; }
export function getReports() { return []; }`;
// This stub belongs only to the preview URL graph. Production modules are unchanged.
const authStub = 'export function isAuthenticated() { return false; }';
function createPreviewServer({ enabled = false, environment = process.env.NODE_ENV } = {}) {
  if (!enabled || environment === 'production') throw new Error('UI preview requires explicit enablement and is forbidden in production.');
  return http.createServer((request, response) => {
    const headers = {
      'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff',
      'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; frame-src 'self'; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'",
      'Permissions-Policy':'microphone=(), camera=(), geolocation=()', 'Referrer-Policy':'no-referrer'
    };
    const reply = (status, body, type='text/plain; charset=utf-8') => { response.writeHead(status,{...headers,'Content-Type':type}); response.end(request.method==='HEAD' ? undefined : body); };
    if (!['GET','HEAD'].includes(request.method)) return reply(405,'Preview is read-only.');
    let pathname;
    try { pathname=decodeURIComponent(new URL(request.url,'http://preview.invalid').pathname); } catch { return reply(400,'Invalid path'); }
    if (pathname === '/source/js/services/app-state.js') return reply(200,stateStub,mime['.js']);
    if (pathname === '/source/js/services/auth-service.js') return reply(200,authStub,mime['.js']);
    let file;
    if (pathname === '/') file=path.join(__dirname,'index.html');
    else if (['/preview.js','/preview.css'].includes(pathname)) file=path.join(__dirname,pathname.slice(1));
    else if (pathname.startsWith('/source/') && sources.has(pathname.slice(8))) file=path.join(root,'frontend',pathname.slice(8));
    else if (pathname.startsWith('/css/') && css.has(pathname.slice(5))) file=path.join(root,'frontend/css',pathname.slice(5));
    else if (pathname.startsWith('/assets/')) {
      const assets=path.join(root,'frontend/assets'); const candidate=path.resolve(root,'frontend','.'+pathname);
      if(candidate.startsWith(assets+path.sep)&&['.svg','.jpeg','.png'].includes(path.extname(candidate))) file=candidate;
    }
    if (!file) return reply(404,'Not available in UI preview.');
    try { reply(200,fs.readFileSync(file),mime[path.extname(file)]); } catch { reply(404,'Not found'); }
  });
}
if (require.main === module) {
  try {
    const flag=process.argv.find(arg=>arg.startsWith('--port=')); const port=flag?Number(flag.slice(7)):3001;
    if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid preview port');
    const server=createPreviewServer({enabled:process.argv.includes('--enable-ui-preview')});
    server.on('error',error=>{console.error('Preview could not start: '+error.message);process.exitCode=1;});
    server.listen(port,'127.0.0.1',()=>console.log(`Development Preview: http://localhost:${port}/#/ui-preview`));
  } catch(error) { console.error(error.message);process.exitCode=1; }
}
module.exports={createPreviewServer};
