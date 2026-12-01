const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {spawnSync}=require('node:child_process');
const {createPreviewServer}=require('./server.cjs');
const listen=server=>new Promise(resolve=>server.listen(0,'127.0.0.1',()=>resolve('http://127.0.0.1:'+server.address().port)));
test('explicit enablement and production refusal',()=>{
  assert.throws(()=>createPreviewServer(),/explicit/);
  assert.throws(()=>createPreviewServer({enabled:true,environment:'production'}),/production/);
  const result=spawnSync(process.execPath,[require.resolve('./server.cjs')],{encoding:'utf8'});
  assert.equal(result.status,1);
});
test('allowlist, stateless dependencies, read-only HTTP and browser policy',async t=>{
  const server=createPreviewServer({enabled:true,environment:'development'});const base=await listen(server);t.after(()=>server.close());
  const index=await fetch(base);assert.equal(index.status,200);assert.match(await index.text(),/Development Preview/);
  assert.match(index.headers.get('content-security-policy'),/connect-src 'none'/);
  assert.match(index.headers.get('content-security-policy'),/form-action 'none'/);
  const stub=await(await fetch(base+'/source/js/services/app-state.js')).text();assert.ok(!/localStorage|sessionStorage|fetch\(/.test(stub));
  const auth=await(await fetch(base+'/source/js/services/auth-service.js')).text();assert.match(auth,/return false/);assert.ok(!/Keycloak|token/.test(auth));
  for(const url of ['/api/auth/me','/api/auth/config','/source/js/app.js','/source/js/router.js','/source/js/voice/controller.js','/backend/server.cjs','/.env','/source/../backend/server.cjs'])assert.equal((await fetch(base+url)).status,404,url);
  for(const method of ['POST','PUT','PATCH','DELETE'])assert.equal((await fetch(base+'/api/reports',{method})).status,405);
  for(const url of ['/source/js/pages/home.js','/source/js/pages/reports.js','/source/js/pages/role-workspace.js','/source/js/pages/settings.js','/source/js/pages/directory.js','/source/js/components/voice-assistant.js','/source/js/components/civic-presentation.js','/source/js/services/registration-schema.js','/preview.js','/css/layout.css'])assert.equal((await fetch(base+url)).status,200,url);
});
test('normal app has no preview entry and retains unauthenticated API protection',async t=>{
  const {app}=require('../../backend/server.cjs');const http=require('node:http');const server=http.createServer(app);const base=await listen(server);t.after(()=>server.close());
  for(const url of ['/preview.js','/preview.css','/source/js/services/app-state.js','/tools/ui-preview/index.html','/ui-preview'])assert.equal((await fetch(base+url)).status,404,url);
  assert.equal((await fetch(base+'/api/auth/me')).status,401);
  const index=await(await fetch(base+'/')).text();assert.match(index,/js\/app.js/);assert.ok(!index.includes('/preview.js'));
  const router=fs.readFileSync('frontend/js/router.js','utf8');assert.ok(!router.includes('ui-preview'));
  const docker=fs.readFileSync('Dockerfile','utf8');assert.ok(!docker.includes('tools/'));assert.match(docker,/COPY (?:--chown=node:node )?frontend\//);assert.match(docker,/COPY (?:--chown=node:node )?backend\//);
});
