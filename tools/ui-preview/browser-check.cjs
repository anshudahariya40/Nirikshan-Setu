const fs=require('fs'),path=require('path'),{spawn}=require('child_process');
const {createPreviewServer}=require('./server.cjs');
const out='design/verification/ui-preview';fs.mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const server=createPreviewServer({enabled:true,environment:'development'});await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
 const profile=path.resolve(out,'browser-profile-'+Date.now());const browser=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--disable-gpu','--no-first-run','--remote-debugging-port=0','--user-data-dir='+profile],{windowsHide:true,stdio:'ignore'});let ws;
 try{
 let endpoint;for(let i=0;i<100;i++){try{const [p,url]=fs.readFileSync(profile+'/DevToolsActivePort','utf8').trim().split(/\r?\n/);endpoint='ws://127.0.0.1:'+p+url;break;}catch{await sleep(100);}}
 if(!endpoint)throw Error('Chrome endpoint unavailable');ws=new WebSocket(endpoint);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});let id=0;const pending=new Map(),errors=[],requests=[],logs=[];
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params);else if(m.method==='Log.entryAdded')logs.push(m.params.entry);else if(m.method==='Network.requestWillBeSent')requests.push({url:m.params.request.url,method:m.params.request.method});};
 const call=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params,sessionId}));});
 const {targetId}=await call('Target.createTarget',{url:'about:blank'});const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});const send=(m,p)=>call(m,p,sessionId);
 await send('Page.enable');await send('Runtime.enable');await send('Network.enable');await send('Log.enable');
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;};
 await send('Page.navigate',{url:`http://127.0.0.1:${port}/#/ui-preview`});
 for(let i=0;i<100;i++){if(await evaluate(`document.querySelectorAll('.preview-role-grid a').length===6`))break;await sleep(100);}
 if(!await evaluate(`document.querySelectorAll('.preview-role-grid a').length===6`))throw Error('Launcher failed '+JSON.stringify({errors,logs,body:await evaluate('document.body.innerText'),requests}) );
 const checks=[];
 for(const width of [360,390,768,1024,1366,1440])for(const language of ['en','hi']){
 await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});
 await evaluate(`document.querySelector('#preview-language').value='${language}';document.querySelector('#preview-language').dispatchEvent(new Event('change'))`);
 for(const role of ['citizen','inspector','worker','contractor','supervisor','municipal-officer']){
 await evaluate(`document.querySelector('#preview-role').value='${role}';document.querySelector('#preview-role').dispatchEvent(new Event('change'))`);await sleep(20);
 const pages=await evaluate(`[...document.querySelector('#preview-page').options].map(o=>o.value)`);
 for(const page of pages){await evaluate(`document.querySelector('#preview-page').value='${page}';document.querySelector('#preview-page').dispatchEvent(new Event('change'))`);await sleep(15);
 const result=await evaluate(`({overflow:document.documentElement.scrollWidth>innerWidth,storage:localStorage.length+sessionStorage.length,actions:document.querySelectorAll('#preview-content [data-action]').length,enabled:document.querySelectorAll('#preview-content button:not(:disabled),#preview-content input:not(:disabled)').length,escapedLinks:[...document.querySelectorAll('#preview-content a[href]')].filter(a=>!a.getAttribute('href').startsWith('#/ui-preview')).length,placeholder:document.querySelectorAll('#preview-content .role-placeholder,#preview-content .preview-placeholder-layout').length,untranslated:/\b(?:workspaceLabel|voiceAssistantReady|voiceAssistantTitle|moduleUnavailableTitle|serviceNotConnected|voiceCommandOpened)\b/.test(document.querySelector('#preview-content').textContent),body:document.querySelector('#preview-content').textContent.length})`);
 if(result.storage||result.actions||result.enabled||result.escapedLinks||result.placeholder||result.untranslated||!result.body)throw Error('Isolation, placeholder, or locale failure '+JSON.stringify({role,page,...result}));
 checks.push({width,language,role,page,...result});
 }
 }
 }
 await evaluate(`location.hash='#/ui-preview/citizen/home'`);await sleep(30);
 await evaluate(`document.querySelector('#preview-data').value='sample';document.querySelector('#preview-data').dispatchEvent(new Event('change'));document.querySelector('#preview-content .workspace-nav a[href*="/history"]').click()`);await sleep(20);
 if(!await evaluate(`location.hash.endsWith('/history')&&document.querySelector('#preview-content').textContent.includes('Sample road surface issue')`))throw Error('Sidebar/sample navigation failed');
 await evaluate(`document.querySelector('#preview-width').value='375';document.querySelector('#preview-width').dispatchEvent(new Event('change'))`);let frame;for(let i=0;i<100;i++){await sleep(100);frame=await evaluate(`({width:document.querySelector('iframe').contentWindow.innerWidth,roles:document.querySelector('iframe').contentDocument.querySelectorAll('#preview-role option').length})`);if(frame.width===375&&frame.roles===7)break;}
 if(frame.width!==375||frame.roles!==7)throw Error('Viewport failed '+JSON.stringify(frame));
 await evaluate(`document.querySelector('#preview-width').value='';document.querySelector('#preview-width').dispatchEvent(new Event('change'));document.querySelector('.preview-toolbar a').click()`);await sleep(20);
 if(!await evaluate(`document.querySelectorAll('.preview-role-grid a').length===6`))throw Error('Return launcher failed');
 const launcherChecks=[];for(const width of [360,390,768,1024,1366,1440]){await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});const layout=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,overflow:document.documentElement.scrollWidth>innerWidth})`);if(layout.overflow)throw Error('Launcher overflow '+JSON.stringify(layout));launcherChecks.push(layout);}
 if(requests.some(r=>r.method!=='GET'||new URL(r.url).pathname.startsWith('/api/')))throw Error('Unexpected mutation/API request');
 if(requests.some(r=>/\/js\/(app\.js|router\.js|voice\/)/.test(r.url)))throw Error('Operational code imported');
 if(errors.length)throw Error('Browser exceptions '+JSON.stringify(errors));
 const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(out+'/launcher.png',Buffer.from(screenshot.data,'base64'));
 fs.writeFileSync(out+'/results.json',JSON.stringify({checks,launcherChecks,requests,errors,viewport:frame},null,2));
 const overflow=checks.filter(c=>c.overflow);console.log(`PASS: ${checks.length} role/page/language/viewport cases; launcher/sidebar/sample navigation; launcher and page responsive widths; 375px embedded viewport; no storage writes, API requests, operational imports or JS exceptions.`);
 console.log('Existing page overflow cases: '+overflow.length);await call('Browser.close');
 }finally{ws?.close();browser.kill();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

