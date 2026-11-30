import {createInitialState,demoAdapter} from "./state.js";
import {icons} from "./icons.js";
import {VoiceController} from "./voice.js";
import {demoApi,apiConfig} from "./api.js";

const app=document.querySelector("#app");
let state=createInitialState();
let route={name:"welcome"};
let voiceState="Ready";
let voiceText="";
let transientField=null;
let photoUrls=[];

function persist(){demoAdapter.write(state)}
function escapeHtml(value=""){return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}
function toast(message){const el=document.createElement("div");el.className="toast";el.textContent=message;document.querySelector("#toast-region").append(el);setTimeout(()=>el.remove(),3500)}
function dateLabel(){return new Intl.DateTimeFormat("en-IN",{day:"2-digit",month:"short",year:"numeric"}).format(new Date())}
function severityClass(s){return "severity-"+String(s||"medium").toLowerCase()}

function brand(){
 return `<div class="brand"><svg class="brand-mark" viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect width="48" height="48" rx="12" fill="#087F72"/><path d="M11 31V20l13-7 13 7v11" stroke="white" stroke-width="2.5"/><path d="M17 31V22h14v9M21 31v-5h6v5" stroke="white" stroke-width="2.2"/><path d="M24 12v8M24 20l8 4M24 20l-8 4" stroke="#E9AA42" stroke-width="2"/><circle cx="24" cy="27" r="7" fill="#087F72" stroke="white" stroke-width="2"/><path d="M24 24v6M21 27h6" stroke="white" stroke-width="1.5"/></svg><span>Nirikshan AI</span></div>`;
}

function welcome(){
 app.innerHTML=`<main class="screen-welcome">
 <section class="welcome-main">
  ${brand()}
  <div class="welcome-content">
   <div class="eyebrow">Voice-first civic inspection</div>
   <h1>Speak. Inspect.<br/>Act.</h1>
   <p class="lead">Report public infrastructure issues naturally. Nirikshan AI turns field observations into structured, actionable maintenance records.</p>
   <div class="workflow"><span class="workflow-step">1 Speak</span><span class="workflow-arrow">→</span><span class="workflow-step">2 Inspect</span><span class="workflow-arrow">→</span><span class="workflow-step">3 Confirm</span><span class="workflow-arrow">→</span><span class="workflow-step">4 Act</span></div>
   <div class="welcome-actions">
    <button class="button button-primary" id="start-inspector">Start voice inspection</button>
    <button class="button button-secondary" id="open-supervisor">Supervisor workspace</button>
   </div>
   <div class="language-switch" aria-label="Language"><button class="chip ${state.language==="hi"?"active":""}" data-lang="hi">हिन्दी</button><button class="chip ${state.language==="en"?"active":""}" data-lang="en">English</button></div>
  </div>
 </section>
 <aside class="welcome-visual" aria-label="Voice inspection preview">
  <div class="city-panel">
   <div class="voice-orb">${icons.mic}</div>
   <div class="city-card"><div class="city-card-head"><strong>Inspection detected</strong><span class="status-pill">Ready to confirm</span></div><p class="muted">Shankar Nagar · Near school<br/>Road · Pothole · High priority</p></div>
   <p class="demo-caption">Microphone access is requested only when inspection starts.</p>
  </div>
 </aside></main>`;
 document.querySelector("#start-inspector").onclick=()=>{state.role="inspector";state.language=state.language||"hi";persist();route={name:"voice"};render()};
 document.querySelector("#open-supervisor").onclick=()=>{state.role="supervisor";persist();route={name:"overview"};render()};
 document.querySelectorAll("[data-lang]").forEach(b=>b.onclick=()=>{state.language=b.dataset.lang;persist();welcome()});
}

const inspectorNav=[["home","Home",icons.home],["inspections","Inspections",icons.list],["voice","Voice",icons.mic],["tasks","Tasks",icons.work],["profile","Profile",icons.user]];
const supervisorNav=[["overview","Overview",icons.home],["inspections","Inspections",icons.list],["infrastructure","Infrastructure",icons.building],["workorders","Work Orders",icons.work],["reports","Reports",icons.chart],["settings","Settings",icons.settings]];

function shell(title,content){
 const isSuper=state.role==="supervisor";
 const nav=isSuper?supervisorNav:inspectorNav;
 app.innerHTML=`<div class="shell"><aside class="sidebar">${brand()}<nav class="nav-list" aria-label="Primary navigation">${nav.map(n=>`<button class="nav-item ${route.name===n[0]?"active":""}" data-route="${n[0]}">${n[2]}<span>${n[1]}</span></button>`).join("")}</nav><div class="sidebar-footer"><button class="nav-item" data-route="notifications">${icons.bell}<span>Notifications</span></button></div></aside>
 <div class="main"><header class="topbar"><div><div class="breadcrumb">${isSuper?"Supervisor workspace":"Field Inspector"}</div><strong>${title}</strong></div><div class="topbar-actions"><button class="icon-button" id="notification-btn" aria-label="Notifications">${icons.bell}</button><div class="avatar">AS</div><span class="role-name">${isSuper?"Supervisor":"Aarav Singh"}</span></div></header><main id="main" class="page">${content}</main></div></div>
 <nav class="mobile-nav" aria-label="Mobile navigation">${(isSuper?supervisorNav.slice(0,5):inspectorNav).map(n=>`<button class="${route.name===n[0]?"active":""}" data-route="${n[0]}">${n[2]}<span>${n[1]}</span></button>`).join("")}</nav>`;
 document.querySelectorAll("[data-route]").forEach(b=>b.onclick=()=>{route={name:b.dataset.route};render()});
 document.querySelector("#notification-btn").onclick=()=>{route={name:"notifications"};render()};
}

function issueRow(i){
 return `<div class="issue-row"><div><strong>${escapeHtml(i.issue)}</strong><br><span class="muted">${escapeHtml(i.id)} · ${escapeHtml(i.location)}</span></div><span>${escapeHtml(i.category)}</span><span class="severity ${severityClass(i.severity)}">${escapeHtml(i.severity)}</span><span class="status">${escapeHtml(i.status)}</span></div>`;
}

function inspectorHome(){
 const assigned=state.inspections.filter(i=>i.status==="Reported").length;
 const content=`<div class="page-header"><div><div class="breadcrumb">${dateLabel()}</div><h2>Good morning, Aarav</h2><p class="muted">Ready for today's inspections.</p></div></div>
 <div class="grid grid-2"><section class="card start-card"><div><div class="eyebrow" style="color:#82d0c5">Field inspection</div><h3>Start a voice inspection</h3><p style="color:#c9d6dc">Speak naturally about what you see.</p><button class="button" id="dashboard-start">${icons.mic}<span>Start inspection</span></button></div><div class="start-orb">${icons.mic}</div></section>
 <section class="card"><div class="section-title"><h3>Assigned inspections</h3><strong>${assigned}</strong></div><p class="muted">3 sites assigned for verification today</p><button class="button button-secondary" data-route="inspections">View assignments</button></section></div>
 ${state.draft?`<div class="card" style="margin-top:16px"><div class="section-title"><h3>Recovered draft</h3><span class="status">Saved locally</span></div><button class="button button-secondary" id="recover-draft">Continue draft</button></div>`:""}
 <div class="section-title"><h3>Recent inspections</h3><button class="button button-secondary" data-route="inspections">View all</button></div><section class="card">${state.inspections.slice(0,3).map(issueRow).join("")}</section>
 <div class="grid grid-4" style="margin-top:16px"><button class="card metric" data-route="inspections"><span>Assigned</span><strong>3</strong><span>Open visits</span></button><button class="card metric" data-route="inspections"><span>Pending</span><strong>${assigned}</strong><span>Awaiting review</span></button><button class="card metric" data-route="inspections"><span>Completed</span><strong>18</strong><span>This month</span></button><button class="card metric critical" data-route="inspections"><span>Urgent</span><strong>2</strong><span>Requires action</span></button></div>`;
 shell("Dashboard",content);
 document.querySelector("#dashboard-start").onclick=()=>{route={name:"voice"};render()};
 document.querySelectorAll("[data-route]").forEach(b=>b.onclick=()=>{route={name:b.dataset.route};render()});
 document.querySelector("#recover-draft")?.addEventListener("click",()=>{route={name:"voice",review:true};render()});
}

const micSvg=icons.mic;
function voicePage(){
 const draft=route.review&&state.draft?state.draft:{category:"",issue:"",location:"",landmark:"",observation:"",severity:"Medium",risk:"",description:"",date:new Date().toISOString().slice(0,10)};
 if(route.review||!transientField) transientField=draft;
 const complete=Object.values({category:draft.category,issue:draft.issue,location:draft.location,description:draft.description}).filter(Boolean).length;
 const progress=Math.round((complete/4)*100);
 const content=`<div class="page-header"><div><div class="breadcrumb">Field inspection</div><h2>Voice inspection</h2></div><button class="button button-secondary" id="cancel-voice">Cancel</button></div>
 <div class="voice-layout">
  <section class="voice-panel"><div class="voice-panel-top"><strong>Live inspection</strong><span class="state-pill">${escapeHtml(voiceState)}</span></div>
   <button class="mic-control ${voiceState==="Listening"?"listening":""}" id="mic" aria-label="${voiceState==="Listening"?"Stop listening":"Start listening"}">${micSvg}</button>
   <div class="waveform ${voiceState==="Listening"?"listening":""}" aria-hidden="true">${"<i class=\"wave-bar\"></i>".repeat(18)}</div>
   <div class="voice-controls"><button class="icon-button" id="pause" aria-label="Pause">Ⅱ</button><button class="icon-button" id="repeat" aria-label="Repeat">↻</button><button class="icon-button" id="stop" aria-label="Stop">■</button></div>
  </section>
  <section class="inspector-panel">
   <div class="card transcript"><div class="section-title"><h3>Live transcription</h3><span class="muted">Hindi / English</span></div><p class="transcript-text">${escapeHtml(voiceText||"कथन यहाँ दिखाई देगा। आप बोलना शुरू कर सकते हैं…")}</p></div>
   <div class="card"><div class="section-title"><h3>Extracted details</h3><span class="status">${progress}% complete</span></div><div class="progress-track"><span style="width:${progress}%"></span></div><div class="field-grid" style="margin-top:14px">
    ${field("Category","category",draft.category,"Road")}
    ${field("Issue","issue",draft.issue,"Pothole")}
    ${field("Location","location",draft.location,"Shankar Nagar")}
    ${field("Landmark","landmark",draft.landmark,"Near school")}
    ${field("Severity","severity",draft.severity,"High",["Low","Medium","High","Critical"])}
    ${field("Potential risk","risk",draft.risk,"Accident")}
   </div><label class="field" style="margin-top:12px"><span>Observation</span><textarea id="field-description">${escapeHtml(draft.description)}</textarea></label></div>
   <div class="card" style="display:flex;justify-content:flex-end;gap:10px"><button class="button button-secondary" id="save-draft">Save draft</button><button class="button button-primary" id="review">Review & confirm</button></div>
  </section>
 </div>`;
 shell("Voice inspection",content);
 const controller=new VoiceController(async(text,interim)=>{
  voiceText=text;
  if(interim){renderPreserveVoice()}else{
   voiceState="Processing";renderPreserveVoice();
   const result=await demoApi.interpretVoice(text);
   transientField={...transientField,...result,date:new Date().toISOString().slice(0,10),inspector:"Aarav Singh"};
   voiceText=text;voiceState="Waiting for confirmation";renderPreserveVoice();
  }
 },s=>{voiceState=s;renderPreserveVoice()});
 document.querySelector("#mic").onclick=()=>controller.start();
 document.querySelector("#stop").onclick=()=>controller.stop();
 document.querySelector("#pause").onclick=()=>{controller.stop();toast("Listening paused")};
 document.querySelector("#repeat").onclick=()=>controller.speak(transientField.description||"कृपया निरीक्षण की समस्या बताइए।",state.language,()=>{});
 document.querySelector("#cancel-voice").onclick=()=>{controller.stop();route={name:"home"};render()};
 ["category","issue","location","landmark","severity","risk"].forEach(k=>document.querySelector("#field-"+k)?.addEventListener("change",e=>{transientField[k]=e.target.value}));
 document.querySelector("#field-description").oninput=e=>transientField.description=e.target.value;
 document.querySelector("#save-draft").onclick=()=>{collectFields();state.draft=transientField;persist();toast("Draft saved locally")};
 document.querySelector("#review").onclick=()=>{collectFields();if(!transientField.category||!transientField.issue||!transientField.location||!transientField.description){toast("Complete category, issue, location and observation");return}state.draft=transientField;persist();route={name:"review"};render()};
}
function field(label,key,value,placeholder,options){
 if(options)return `<label class="field"><span>${label}</span><select id="field-${key}">${options.map(o=>`<option ${o===value?"selected":""}>${o}</option>`).join("")}</select></label>`;
 return `<label class="field"><span>${label}</span><input id="field-${key}" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}"></label>`;
}
function collectFields(){["category","issue","location","landmark","severity","risk"].forEach(k=>{const el=document.querySelector("#field-"+k);if(el)transientField[k]=el.value});const desc=document.querySelector("#field-description");if(desc)transientField.description=desc.value}
function renderPreserveVoice(){const oldRoute=route;voicePage();route=oldRoute}

function reviewPage(){
 const d=route.record||state.draft||transientField||{};
 const content=`<div class="page-header"><div><div class="breadcrumb">Field inspection / Review</div><h2>Confirm inspection report</h2><p class="muted">Review the details before saving in local demonstration storage.</p></div></div>
 <div class="detail-layout"><section class="card"><div class="section-title"><h3>Report details</h3><span class="severity ${severityClass(d.severity)}">AI suggestion: ${escapeHtml(d.severity||"Medium")}</span></div><div class="field-grid">
 ${field("Infrastructure category","category",d.category,"Road")}${field("Issue title","issue",d.issue,"Pothole")}${field("Location","location",d.location,"Location")}${field("Landmark","landmark",d.landmark,"Landmark")}
 ${field("Inspection date","date",d.date||new Date().toISOString().slice(0,10),"")}${field("Inspector","inspector",d.inspector||"Aarav Singh","")}
 </div><label class="field" style="margin-top:12px"><span>Description</span><textarea id="review-description">${escapeHtml(d.description||"")}</textarea></label>
 <label class="field" style="margin-top:12px"><span>Evidence photos (optional)</span><input type="file" id="photos" accept="image/*" multiple></label><div class="photo-preview" id="photo-preview">${photoUrls.map((u,i)=>`<div><img src="${u}" alt="Evidence preview ${i+1}"></div>`).join("")}</div>
 </section><aside class="card"><h3>Confirmation</h3><p class="muted">AI-suggested severity is not supervisor-verified severity.</p><div class="field"><label for="action">Recommended maintenance action</label><select id="action"><option>Inspect and repair safely</option><option>Temporary barricade</option><option>Emergency response</option></select></div><div class="modal-actions" style="justify-content:flex-start;flex-wrap:wrap"><button class="button button-primary" id="submit">Confirm & save</button><button class="button button-secondary" id="review-draft">Save draft</button><button class="button button-secondary" id="review-cancel">Cancel</button></div></aside></div>`;
 shell("Review report",content);
 document.querySelector("#photos").onchange=e=>{photoUrls=[];for(const file of e.target.files){const u=URL.createObjectURL(file);photoUrls.push(u)}renderReviewPhotos()};
 document.querySelector("#review-draft").onclick=()=>{collectReview();state.draft=d;persist();toast("Draft saved locally")};
 document.querySelector("#review-cancel").onclick=()=>{route={name:"voice"};render()};
 document.querySelector("#submit").onclick=()=>{collectReview();if(!d.category||!d.issue||!d.location||!d.description){toast("All required fields must be completed");return}confirmSubmit(d)};
}
function renderReviewPhotos(){const box=document.querySelector("#photo-preview");if(box)box.innerHTML=photoUrls.map((u,i)=>`<div><img src="${u}" alt="Evidence preview ${i+1}"></div>`).join("")}
function collectReview(){const d=route.record||state.draft||transientField||{};["category","issue","location","landmark","date","inspector"].forEach(k=>{const el=document.querySelector("#field-"+k);if(el)d[k]=el.value});const desc=document.querySelector("#review-description");if(desc)d.description=desc.value;route.record=d}
function confirmSubmit(d){
 const backdrop=document.createElement("div");backdrop.className="modal-backdrop";backdrop.innerHTML=`<div class="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title"><h3 id="confirm-title">Save this inspection?</h3><p class="muted">This creates a local demonstration record. No government or external system is contacted.</p><div class="modal-actions"><button class="button button-secondary" id="no">Cancel</button><button class="button button-primary" id="yes">Save record</button></div></div>`;document.body.append(backdrop);
 backdrop.querySelector("#no").onclick=()=>backdrop.remove();backdrop.querySelector("#yes").onclick=async()=>{
  backdrop.querySelector("#yes").disabled=true;backdrop.querySelector("#yes").textContent="Saving...";
  const result=await demoApi.createInspection(d);if(result.ok){d.id=result.record.id;d.status="Reported";d.severity=d.severity||"Medium";state.inspections.unshift(d);state.draft=null;persist();backdrop.remove();toast("Inspection saved locally");route={name:"inspections"};render()}
 };
}

function overviewPage(){
 const high=state.inspections.filter(i=>i.severity==="High"||i.severity==="Critical").length;
 const pending=state.inspections.filter(i=>i.status==="Reported"||i.status==="Under Review").length;
 const content=`<div class="page-header"><div><div class="breadcrumb">${dateLabel()}</div><h2>Operations overview</h2><p class="muted">Public infrastructure status and priority actions.</p></div><button class="button button-primary" id="new-order">Create work order</button></div>
 <div class="grid grid-4">
  ${metric("Total reports",state.inspections.length,"All infrastructure","inspections")}
  ${metric("Critical / high",high,"Requires priority","inspections","critical")}
  ${metric("Pending verification",pending,"Awaiting review","inspections")}
  ${metric("Active work orders",state.workOrders.length,"Maintenance in progress","workorders")}
 </div>
 <div class="grid grid-2" style="margin-top:16px"><section class="card"><div class="section-title"><h3>Priority action queue</h3><button class="button button-secondary" data-route="inspections">Open queue</button></div>${state.inspections.slice(0,4).map(issueRow).join("")}</section>
 <section class="card"><div class="section-title"><h3>Infrastructure categories</h3></div>${["Road","Streetlight","Drainage","Water"].map((c,i)=>`<div style="display:grid;grid-template-columns:100px 1fr 30px;align-items:center;gap:10px;margin:14px 0"><span>${c}</span><div class="progress-track"><span style="width:${[72,44,58,31][i]}%"></span></div><strong>${[5,3,4,2][i]}</strong></div>`).join("")}</section></div>`;
 shell("Overview",content);
 document.querySelector("#new-order").onclick=()=>{route={name:"workorders",create:true};render()};
 document.querySelectorAll("[data-route]").forEach(b=>b.onclick=()=>{route={name:b.dataset.route};render()});
}
function metric(label,value,note,target,extra=""){return `<button class="card metric ${extra}" data-route="${target}"><span>${label}</span><strong>${value}</strong><span>${note}</span></button>`}

function inspectionsPage(){
 let filter="All";
 let query="";
 const content=()=>{
  const filtered=state.inspections.filter(i=>(filter==="All"||i.severity===filter)&&(i.id.toLowerCase().includes(query.toLowerCase())||i.location.toLowerCase().includes(query.toLowerCase())||i.category.toLowerCase().includes(query.toLowerCase())));
  return `<div class="page-header"><div><div class="breadcrumb">${state.role==="supervisor"?"Supervisor /":"Field /"} Inspections</div><h2>Inspection reports</h2></div>${state.role==="inspector"?`<button class="button button-primary" id="new-inspection">New inspection</button>`:""}</div>
  <section class="card"><div class="toolbar"><input class="field search" id="search" type="search" value="${escapeHtml(query)}" placeholder="Search ID, location or category"><select id="filter" class="field" style="width:auto"><option>All</option><option ${filter==="Critical"?"selected":""}>Critical</option><option ${filter==="High"?"selected":""}>High</option><option ${filter==="Medium"?"selected":""}>Medium</option></select></div>
  <div class="table-wrap"><table class="table"><thead><tr><th>Report</th><th>Category</th><th>Location</th><th>Severity</th><th>Status</th><th>Date</th></tr></thead><tbody>${filtered.map(i=>`<tr class="clickable" data-id="${i.id}"><td><strong>${i.id}</strong><br><span class="muted">${escapeHtml(i.issue)}</span></td><td>${i.category}</td><td>${escapeHtml(i.location)}</td><td><span class="severity ${severityClass(i.severity)}">${i.severity}</span></td><td>${i.status}</td><td>${i.date}</td></tr>`).join("")}</tbody></table></div>${filtered.length?"":`<div class="empty">No matching inspection reports.</div>`}</section>`;
 };
 shell("Inspections",content());
 document.querySelector("#search").oninput=e=>{query=e.target.value;renderInspectionsPreserve(query,filter)};
 document.querySelector("#filter").onchange=e=>{filter=e.target.value;renderInspectionsPreserve(query,filter)};
 document.querySelector("#new-inspection")?.addEventListener("click",()=>{route={name:"voice"};render()});
 document.querySelectorAll("tr[data-id]").forEach(tr=>tr.onclick=()=>{route={name:"detail",id:tr.dataset.id};render()});
}
function renderInspectionsPreserve(q,f){query=q;filter=f;inspectionsPage()}

function detailPage(){
 const i=state.inspections.find(x=>x.id===route.id)||state.inspections[0];
 const steps=["Reported","Under Review","Assigned","In Progress","Resolved","Verified"];
 const idx=steps.indexOf(i.status); if(idx<0)i.status="Reported";
 const content=`<div class="page-header"><div><div class="breadcrumb">Inspections / ${i.id}</div><h2>${escapeHtml(i.issue)}</h2><p class="muted">${i.location} · ${i.category}</p></div>${state.role==="supervisor"?`<button class="button button-primary" id="create-order">Create work order</button>`:""}</div>
 <div class="detail-layout"><section class="card"><div class="section-title"><h3>Inspection details</h3><span class="severity ${severityClass(i.severity)}">${i.severity}</span></div><p>${escapeHtml(i.description)}</p><div class="field-grid"><div class="field"><label>Location</label><strong>${escapeHtml(i.location)}</strong></div><div class="field"><label>Landmark</label><strong>${escapeHtml(i.landmark||"Not provided")}</strong></div><div class="field"><label>Inspector</label><strong>${escapeHtml(i.inspector||"Aarav Singh")}</strong></div><div class="field"><label>Inspection date</label><strong>${i.date}</strong></div></div></section>
 <aside class="card"><h3>Status timeline</h3><div class="timeline">${steps.map((s,n)=>`<div class="timeline-item ${n<=idx?"done":""}"><span class="timeline-dot"></span><div><strong>${s}</strong><br><span class="muted">${n===idx?"Current status":" "}</span></div></div>`).join("")}</div>${state.role==="supervisor"?`<div class="field"><label for="next-status">Update status</label><select id="next-status">${nextStatuses(i.status).map(s=>`<option>${s}</option>`).join("")}</select></div><button class="button button-primary" id="update-status" style="margin-top:10px">Update status</button>`:""}</aside></div>`;
 shell("Inspection detail",content);
 document.querySelector("#create-order")?.addEventListener("click",()=>{route={name:"workorders",create:true,inspection:i.id};render()});
 document.querySelector("#update-status")?.addEventListener("click",()=>{i.status=document.querySelector("#next-status").value;persist();toast("Status updated");detailPage()});
}
function nextStatuses(status){const steps=["Reported","Under Review","Assigned","In Progress","Resolved","Verified"];const idx=steps.indexOf(status);const next=[];if(idx===0||idx===1)next.push(steps[idx+1]);if(idx===2||idx===3)next.push(steps[idx+1]);if(idx===4)next.push("Verified");if(next.length===0)next.push(status);return next}

function workOrdersPage(){
 const content=`<div class="page-header"><div><div class="breadcrumb">Supervisor / Work Orders</div><h2>Maintenance work orders</h2></div><button class="button button-primary" id="new-work">Create work order</button></div>
 <div class="table-wrap"><table class="table"><thead><tr><th>Work order</th><th>Linked inspection</th><th>Assigned worker</th><th>Priority</th><th>Due date</th><th>Status</th></tr></thead><tbody>${state.workOrders.map(w=>`<tr><td><strong>${w.id}</strong></td><td>${w.inspectionId}</td><td>${escapeHtml(w.worker)}</td><td><span class="severity ${severityClass(w.priority)}">${w.priority}</span></td><td>${w.due}</td><td>${w.status}</td></tr>`).join("")}</tbody></table></div>`;
 shell("Work orders",content);
 document.querySelector("#new-work").onclick=()=>openWorkOrderModal(route.inspection||state.inspections[0]?.id);
 if(route.create&&!route.modalShown){route.modalShown=true;setTimeout(()=>openWorkOrderModal(route.inspection||state.inspections[0]?.id),0)}
}
function openWorkOrderModal(inspectionId){
 const backdrop=document.createElement("div");backdrop.className="modal-backdrop";backdrop.innerHTML=`<div class="modal"><h3>Create maintenance task</h3><div class="field"><label>Linked inspection</label><select id="wo-inspection">${state.inspections.map(i=>`<option ${i.id===inspectionId?"selected":""}>${i.id}</option>`).join("")}</select></div><div class="field" style="margin-top:10px"><label>Assigned worker</label><input id="wo-worker" value="Civil Maintenance Team A"></div><div class="field-grid" style="margin-top:10px"><div class="field"><label>Priority</label><select id="wo-priority"><option>High</option><option>Critical</option><option>Medium</option></select></div><div class="field"><label>Due date</label><input id="wo-due" type="date" value="2026-12-05"></div></div><div class="modal-actions"><button class="button button-secondary" id="wo-cancel">Cancel</button><button class="button button-primary" id="wo-save">Create</button></div></div>`;document.body.append(backdrop);
 backdrop.querySelector("#wo-cancel").onclick=()=>backdrop.remove();backdrop.querySelector("#wo-save").onclick=()=>{const worker=backdrop.querySelector("#wo-worker").value.trim();if(!worker){toast("Assign a maintenance worker");return}const wo={id:"WO-"+Math.floor(400+Math.random()*500),inspectionId:backdrop.querySelector("#wo-inspection").value,worker,priority:backdrop.querySelector("#wo-priority").value,due:backdrop.querySelector("#wo-due").value,status:"Assigned"};state.workOrders.unshift(wo);persist();backdrop.remove();toast("Work order created locally");workOrdersPage()};
}

function infrastructurePage(){
 const assets=[["NH Link — Ward 4","Road","Asset active"],["Ward 12 Market","Streetlight","Needs inspection"],["Azad Colony Drain","Drainage","Blocked"],["Ward 6 Tube Well","Water","Asset active"]];
 shell("Infrastructure",`<div class="page-header"><div><div class="breadcrumb">Supervisor / Infrastructure</div><h2>Infrastructure asset directory</h2></div></div><section class="card">${assets.map(a=>`<div class="issue-row"><div><strong>${a[0]}</strong><br><span class="muted">Asset ID: AST-${Math.floor(1000+Math.random()*800)}</span></div><span>${a[1]}</span><span class="status">${a[2]}</span><button class="button button-secondary">View</button></div>`).join("")}</section>`);
}
function reportsPage(){
 shell("Reports & analytics",`<div class="page-header"><div><div class="breadcrumb">Supervisor / Reports</div><h2>Reports & analytics</h2></div><button class="button button-secondary" id="export">Export CSV</button></div><section class="card"><div class="section-title"><h3>Report summary</h3><span class="status">Local demonstration data</span></div><div class="table-wrap"><table class="table"><thead><tr><th>Category</th><th>Reported</th><th>In progress</th><th>Resolved</th></tr></thead><tbody><tr><td>Road</td><td>5</td><td>2</td><td>3</td></tr><tr><td>Streetlight</td><td>3</td><td>1</td><td>2</td></tr><tr><td>Drainage</td><td>4</td><td>2</td><td>1</td></tr></tbody></table></div></section>`);
 document.querySelector("#export").onclick=()=>{const csv="ID,Category,Location,Severity,Status\n"+state.inspections.map(i=>[i.id,i.category,i.location,i.severity,i.status].join(",")).join("\n");const blob=new Blob([csv],{type:"text/csv"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="nirikshan-inspections.csv";a.click();toast("CSV export prepared")};
}
function notificationsPage(){shell("Notifications",`<div class="page-header"><div><div class="breadcrumb">Workspace / Notifications</div><h2>Notifications</h2></div><button class="button button-secondary" id="mark-read">Mark all read</button></div><section class="card">${state.notifications.map(n=>`<div class="issue-row"><div><strong>${n.unread?"• ":""}${escapeHtml(n.text)}</strong></div><span></span><span></span><span class="status">${n.unread?"Unread":"Read"}</span></div>`).join("")}</section>`);document.querySelector("#mark-read").onclick=()=>{state.notifications.forEach(n=>n.unread=false);persist();notificationsPage();toast("Notifications marked read")}}
function tasksPage(){shell("Tasks",`<div class="page-header"><div><h2>Assigned tasks</h2></div></div><section class="card">${issueRow(state.inspections[0])}<div class="empty" style="padding:20px">No additional maintenance tasks assigned.</div></section>`)}
function profilePage(){shell("Profile",`<div class="page-header"><div><h2>Your profile</h2></div></div><section class="card" style="max-width:600px"><div class="field-grid"><div class="field"><label>Full name</label><strong>Aarav Singh</strong></div><div class="field"><label>Role</label><strong>Field Inspector</strong></div><div class="field"><label>Inspector zone</label><strong>North Ward</strong></div><div class="field"><label>Language</label><select id="profile-lang"><option ${state.language==="hi"?"selected":""} value="hi">हिन्दी</option><option ${state.language==="en"?"selected":""} value="en">English</option></select></div></div><button class="button button-secondary" id="logout" style="margin-top:18px">Exit to welcome</button></section>`);document.querySelector("#profile-lang").onchange=e=>{state.language=e.target.value;persist()};document.querySelector("#logout").onclick=()=>{route={name:"welcome"};render()}}
function settingsPage(){shell("Settings",`<div class="page-header"><div><h2>Language & voice settings</h2></div></div><section class="card" style="max-width:700px"><div class="field-grid"><div class="field"><label>Assistant language</label><select id="settings-lang"><option value="hi" ${state.language==="hi"?"selected":""}>हिन्दी</option><option value="en" ${state.language==="en"?"selected":""}>English</option></select></div><div class="field"><label>Speech recognition</label><strong>${window.SpeechRecognition||window.webkitSpeechRecognition?"Available":"Use manual input in unsupported browsers"}</strong></div></div><p class="muted">Demo data is stored only in this browser. API mode: ${apiConfig.mode}.</p></section>`);document.querySelector("#settings-lang").onchange=e=>{state.language=e.target.value;persist();toast("Language preference saved")}}

function render(){
 if(route.name==="welcome"){welcome();return}
 if(route.name==="home")inspectorHome();
 else if(route.name==="overview")overviewPage();
 else if(route.name==="voice")voicePage();
 else if(route.name==="review")reviewPage();
 else if(route.name==="inspections")inspectionsPage();
 else if(route.name==="detail")detailPage();
 else if(route.name==="workorders")workOrdersPage();
 else if(route.name==="infrastructure")infrastructurePage();
 else if(route.name==="reports")reportsPage();
 else if(route.name==="notifications")notificationsPage();
 else if(route.name==="tasks")tasksPage();
 else if(route.name==="profile")profilePage();
 else if(route.name==="settings")settingsPage();
 else if(state.role==="supervisor")overviewPage();
 else inspectorHome();
}
render();
