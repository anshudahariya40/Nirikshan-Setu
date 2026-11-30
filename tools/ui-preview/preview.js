import { homePage } from '/source/js/pages/home.js';
import { roleHomePage, workspaceModulePage } from '/source/js/pages/role-workspace.js';
import { settingsPage } from '/source/js/pages/settings.js';
import { directoryPage } from '/source/js/pages/directory.js';
import { historyPage, reportEditorPage } from '/source/js/pages/reports.js';
import { emptyReport } from '/source/js/services/report-schema.js';
import { supervisorReviewPage, workOrdersPage, contractorFeaturePage } from '/source/js/pages/operations.js';
import { workspaceShell } from '/source/js/components/workspace-shell.js';
import { icon } from '/source/js/utils/dom.js';

const roles = [
  { id:'citizen', title:'Citizen Dashboard', renderer:'citizen', name:'Preview Citizen', pages:['home','report/new','history','history/drafts','directory','workspace/citizen/service-status','settings'] },
  { id:'inspector', title:'Inspection Inspector Dashboard', renderer:'inspector', name:'Preview Inspector', pages:['home','report/new','work-orders','history/drafts','history','asset-map','directory','settings'] },
  { id:'worker', title:'Worker Dashboard', renderer:'worker', name:'Preview Worker', pages:['home','work-orders','workspace/worker/navigation','history/drafts','history','settings'] },
  { id:'contractor', title:'Contractor Dashboard', renderer:'contractor', name:'Preview Contractor', pages:['home','work-orders','projects','history','settings'] },
  { id:'supervisor', title:'Supervisor Dashboard', renderer:'supervisor', name:'Preview Supervisor', pages:['home','history','workspace/supervisor/assign-work','workspace/supervisor/team-management','work-orders','supervisor/review','workspace/supervisor/analytics','settings'] },
  { id:'municipal-officer', title:'Municipal Corporation Officer Dashboard', renderer:'municipal_officer', name:'Preview Municipal Officer', pages:['home','workspace/municipal_officer/citizen-complaints','workspace/municipal_officer/departments','workspace/municipal_officer/inspection-reports','workspace/municipal_officer/task-allocation','workspace/municipal_officer/resolution-tracking','workspace/municipal_officer/analytics','settings'] }
];
const labels={home:'Dashboard','report/new':'New report',history:'Report history','history/drafts':'Saved drafts',directory:'Directory',settings:'Settings',projects:'Projects',team:'Team','work-orders':'Work orders','supervisor/review':'Review queue','asset-map':'Asset map',assignments:'Assigned work',operations:'Municipal operations','workspace/citizen/service-status':'Service status','workspace/worker/navigation':'Navigation','workspace/supervisor/assign-work':'Assign work','workspace/supervisor/team-management':'Team management','workspace/supervisor/analytics':'Analytics','workspace/municipal_officer/citizen-complaints':'Citizen complaints','workspace/municipal_officer/departments':'Department management','workspace/municipal_officer/inspection-reports':'Inspection reports','workspace/municipal_officer/task-allocation':'Task allocation','workspace/municipal_officer/resolution-tracking':'Resolution tracking','workspace/municipal_officer/analytics':'Reports and analytics'};
const content=document.querySelector('#preview-content');
const roleSelect=document.querySelector('#preview-role'),pageSelect=document.querySelector('#preview-page');
const params=new URLSearchParams(location.search);
let language=params.get('language')==='hi'?'hi':'en',sample=params.get('data')==='sample';
document.querySelector('#preview-language').value=language;
document.querySelector('#preview-data').value=sample?'sample':'empty';
document.documentElement.lang=language;
const viewport=document.querySelector('#preview-viewport');
if(params.has('embedded'))document.querySelector('#preview-width').closest('label').hidden=true;
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
roleSelect.innerHTML+=roles.map(role=>`<option value="${role.id}">${role.title}</option>`).join('');
const routeFor=(role,page='home')=>`#/ui-preview/${role}/${page}`;
function selected(){const parts=location.hash.replace(/^#\//,'').split('/');return {role:roles.find(r=>r.id===parts[1]),page:parts.slice(2).join('/')||'home'};}
function placeholder(role,page){return `<section class="empty-state"><span class="overline">Development Preview</span><h1>${escape(page==='home'?role.title:labels[page]||'Page preview')}</h1><p>No presentation component is registered for this page.</p><p>${escape(role.name)} · Sample data only</p></section>`;}
function sanitizeRenderedMarkup(){
  // Production handlers and router are never imported. Strip action attributes as a second boundary.
  content.querySelectorAll('button,input,textarea,select').forEach(control=>{control.disabled=true;control.title='Presentation only — action disabled';});
  content.querySelectorAll('form').forEach(form=>{form.removeAttribute('action');});
  content.querySelectorAll('*').forEach(node=>{for(const attr of [...node.attributes])if(attr.name.startsWith('data-')||attr.name.startsWith('on'))node.removeAttribute(attr.name);});
  const {role}=selected();
  content.querySelectorAll('a').forEach(link=>{
    const href=link.getAttribute('href')||'';let page=href.replace(/^#\//,'');
    if(page.startsWith('ui-preview/'))return;
    if(page.startsWith('home/'))page='home';
    if(role?.pages.includes(page)){link.href=routeFor(role.id,page);return;}
    if(href==='#/welcome'){link.href='#/ui-preview';link.title='Return to development preview launcher';return;}
    link.removeAttribute('href');link.setAttribute('aria-disabled','true');link.title='Unavailable in presentation preview';
  });
}
function render(){
  if(!viewport.hidden) viewport.src=`/?embedded=1&language=${language}&data=${sample?'sample':'empty'}${location.hash}`;
  const {role,page}=selected();roleSelect.value=role?.id||'';
  pageSelect.innerHTML=(role?.pages||[]).map(p=>`<option value="${p}">${labels[p]}</option>`).join('');pageSelect.disabled=!role;
  if(!role){content.innerHTML=`<main class="preview-launcher"><img src="/assets/icons/brand.svg" width="56" height="56" alt=""><h1>Nirikshan AI UI previews</h1><p>Choose a workspace. These are isolated presentation previews, not authenticated sessions.</p><div class="preview-role-grid">${roles.map(r=>`<a href="${routeFor(r.id)}">${icon('user',24)}<strong>${r.title}</strong><small>${r.renderer?'Existing presentation components':'Minimal placeholder'}</small></a>`).join('')}</div></main>`;return;}
  const safePage=role.pages.includes(page)?page:'home';pageSelect.value=safePage;
  const profile={name:role.name,city:'Sample City',district:'Sample District',organization:'Preview Organization',organizationType:'private'};
  const reports=sample?[{id:'PREVIEW-001',type:role.renderer==='inspector'?'inspection':'complaint',category:'Roads',issue:'Sample road surface issue',location:'Sample Ward',status:'Reported',severity:'Medium',createdAt:'2026-01-01T09:00:00Z',demo:true}]:[];
  if(role.renderer){
    if(safePage==='home')content.innerHTML=role.renderer==='worker'||role.renderer==='municipal_officer'?roleHomePage(language,role.renderer,profile,true,'ready','',{voiceMode:true}):homePage(language,role.renderer,profile,reports,[],true,true,'ready','',{voiceMode:true});
    else if(safePage==='report/new'&&(role.renderer==='inspector'||role.renderer==='citizen')){const report=emptyReport(role.renderer,profile);if(sample)Object.assign(report,{assetName:'Sample bridge inspection',assetId:'SAMPLE-ASSET-01',category:'Roads',issue:'Surface cracking',location:'Sample Ward',description:'Sample observation for layout review only.',severity:'Medium'});content.innerHTML=reportEditorPage(language,role.renderer,report,{demo:true,voiceState:'ready'});}
    else if(safePage==='history'||safePage==='history/drafts')content.innerHTML=historyPage(language,role.renderer,profile,reports,[],safePage.endsWith('drafts'),false);
    else if(safePage==='supervisor/review')content.innerHTML=supervisorReviewPage(language,role.renderer,profile,reports,false);
    else if(safePage==='work-orders')content.innerHTML=workOrdersPage(language,role.renderer,profile,[],false);
    else if(safePage==='settings')content.innerHTML=settingsPage(language,role.renderer,profile,{voiceMode:true,voiceSpeed:1,notifications:false},true);
    else if(safePage==='directory')content.innerHTML=directoryPage(language,role.renderer,profile,true,{});
    else if(safePage==='projects'||safePage==='team')content.innerHTML=contractorFeaturePage(language,role.renderer,profile,true,safePage);
    else content.innerHTML=workspaceModulePage(language,role.renderer,safePage,profile,true,'ready','',{voiceMode:true});
  } else content.innerHTML=`<div class="preview-placeholder-layout"><nav aria-label="Preview sidebar">${role.pages.map(p=>`<a href="${routeFor(role.id,p)}" ${p===safePage?'aria-current="page"':''}>${labels[p]}</a>`).join('')}</nav><main>${placeholder(role,safePage)}</main></div>`;
  sanitizeRenderedMarkup();document.querySelector('#preview-announcement').textContent=`${role.title}: ${labels[safePage]}`;
}
roleSelect.addEventListener('change',()=>{location.hash=roleSelect.value?routeFor(roleSelect.value):'#/ui-preview';});
pageSelect.addEventListener('change',()=>{const {role}=selected();if(role)location.hash=routeFor(role.id,pageSelect.value);});
document.querySelector('#preview-language').addEventListener('change',event=>{language=event.target.value;document.documentElement.lang=language;render();});
document.querySelector('#preview-data').addEventListener('change',event=>{sample=event.target.value==='sample';render();});
document.querySelector('#preview-width').addEventListener('change',event=>{
  // A real nested viewport is needed for existing media queries, not just a narrow div.
  const width=event.target.value;
  viewport.hidden=!width; content.hidden=Boolean(width);
  viewport.width=width||'100%';
  if(width)viewport.src=`/?embedded=1&language=${language}&data=${sample?'sample':'empty'}${location.hash}`;
  else viewport.removeAttribute('src');
});
content.addEventListener('submit',event=>event.preventDefault());
window.addEventListener('hashchange',render);
render();
