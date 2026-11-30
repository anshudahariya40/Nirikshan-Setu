import { translate } from "../services/app-state.js";
import { icon } from "../utils/dom.js";
import { registrationRoles, registrationFieldDefinitions, commonRegistrationFields, roleFields, fieldRequired, validateDraft } from "./registration-draft.js";

// Drafts are reviewed before submission; only the backend can assign an approved role.
const draft = { initialized: false, mode: "registration", role: null, stage: "roles", common: {}, roles: {}, sources: {}, proposals: {}, errors: {} };
const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
const values = () => ({ ...draft.common, ...(draft.roles[draft.role] || {}) });
const sourceKey = key => (commonRegistrationFields.includes(key) ? "common" : draft.role) + ":" + key;
function save(key, value, source) {
  if (commonRegistrationFields.includes(key)) draft.common[key] = value;
  else (draft.roles[draft.role] ||= {})[key] = value;
  draft.sources[sourceKey(key)] = source;
  delete draft.errors[key];
}

export class RegistrationFlow extends HTMLElement {
  connectedCallback() {
    queueMicrotask(() => {
      if (!this.isConnected) return;
      const mode = this.getAttribute("mode") || "registration";
      if (draft.mode !== mode) {
        Object.assign(draft, { initialized: false, mode, role: null, stage: "roles", common: {}, roles: {}, sources: {}, proposals: {}, errors: {} });
      }
      if (!draft.initialized) {
        this.querySelectorAll('[data-signup-field]').forEach(input => { draft.common[input.dataset.signupField] = input.value; });
        draft.initialized = true;
      }
      this.abort?.abort(); this.abort = new AbortController();
      const options = { signal: this.abort.signal };
      this.addEventListener("click", event => this.onClick(event), options);
      this.addEventListener("input", event => this.onInput(event), options);
      this.addEventListener("change", event => this.onInput(event), options);
      this.addEventListener("submit", event => {
        if (!event.target.matches('[data-draft-form]')) return;
        event.preventDefault(); this.review();
      }, options);
      // Keep account creation gated until a valid role draft has been reviewed.
      this.addEventListener("submit", event => {
        if (event.target.id === "account-registration-form" && (draft.stage !== "review" || Object.keys(validateDraft(draft.role, values())).length)) {
          event.preventDefault(); event.stopImmediatePropagation();
        }
      }, { ...options, capture: true });
      this.render();
      // Selecting a role fills a draft; it does not change the account's assigned role.
      const entryRole = this.getAttribute("initial-ui-role");
      if (entryRole && (draft.role !== entryRole || draft.stage === "roles")) this.selectRole(entryRole);
    });
  }
  disconnectedCallback() { this.abort?.abort(); }
  t(key) { return translate(key, this.getAttribute("language") || "en"); }
  fieldKeys(role = draft.role) {
    if (this.getAttribute("mode") === "application") {
      return registrationRoles.find(item => item.id === role)?.fields || [];
    }
    return roleFields(role);
  }
  onInput(event) {
    const key = event.target.dataset.draftField;
    if (!key || !this.fieldKeys().includes(key)) return;
    save(key, event.target.value, "manual"); delete draft.proposals[key];
    event.target.removeAttribute("aria-invalid");
    event.target.closest('.draft-field')?.classList.remove('voice-filled');
    event.target.closest('.draft-field')?.querySelectorAll('.field-error,.draft-proposal,.draft-voice-badge').forEach(node => node.remove());
    event.target.removeAttribute('aria-describedby');
  }
  onClick(event) {
    const target = event.target.closest('[data-ui-role],[data-flow-action],[data-accept-field],[data-reject-field]');
    if (!target || !this.contains(target)) return;
    if (target.dataset.uiRole) { this.selectRole(target.dataset.uiRole); return; }
    if (target.dataset.acceptField) {
      const key = target.dataset.acceptField;
      if (Object.hasOwn(draft.proposals,key)) { save(key,draft.proposals[key],"voice"); delete draft.proposals[key]; }
      this.render(key); return;
    }
    if (target.dataset.rejectField) { delete draft.proposals[target.dataset.rejectField]; this.render(target.dataset.rejectField); return; }
    if (target.dataset.flowAction === "back") {
      if (this.getAttribute("mode") === "application") {
        location.hash = "#/role-application";
        return;
      }
      draft.stage="roles"; draft.errors={}; this.render(true);
      this.dispatchEvent(new CustomEvent("registration-ui-back", { bubbles:true }));
    }
    if (target.dataset.flowAction === "edit") {
      draft.stage="form"; this.render(true);
      this.dispatchEvent(new CustomEvent("registration-ui-edit", { bubbles:true }));
    }
  }
  selectRole(role) {
    if (!registrationRoles.some(item=>item.id===role)) return false;
    draft.role=role; draft.stage="form"; draft.errors={}; draft.proposals={};
    this.render(true); return true;
  }
  review() {
    draft.errors=validateDraft(draft.role,values(),{includeCommon:this.getAttribute("mode")!=="application"});
    if (Object.keys(draft.proposals).length) { this.render(true); this.querySelector('[data-accept-field]')?.focus(); return false; }
    if(Object.keys(draft.errors).length){this.render(Object.keys(draft.errors)[0]);return false;}
    draft.stage="review"; this.render(true);
    this.dispatchEvent(new CustomEvent("registration-ui-review", { bubbles:true, detail:this.getDraft() }));
    return true;
  }
  getDraft() {
    const role = registrationRoles.find(item => item.id === draft.role);
    const current = values();
    return {
      schemaVersion: "role-application-v1",
      uiRole: draft.role,
      fields: Object.fromEntries((role?.fields || []).map(key => [key, current[key] || ""]))
    };
  }
  // Trusted adapter supplies structured public fields only, never raw speech/credentials.
  applyVoiceUpdate(update) {
    if (!update || typeof update !== "object" || document.querySelector('[data-startup-setup][open]')) return false;
    if (update.role !== undefined && !registrationRoles.some(item=>item.id===update.role)) return false;
    if (Object.keys(update).some(key => !["role", "fields", "awaitingFields", "replace"].includes(key))) return false;
    if (update.replace !== undefined && typeof update.replace !== "boolean") return false;
    const role=update.role ?? draft.role;
    if (!role) return false;
    const entries=Object.entries(update.fields || {});
    if (entries.some(([key,value])=>!this.fieldKeys(role).includes(key)||typeof value!=="string"||value.length>(key==="email"?254:120))) return false;
    if (update.role && update.role!==draft.role) this.selectRole(update.role);
    draft.stage="form";
    for(const [key,value] of entries){
      const current=values()[key];
      if(!update.replace && current && current!==value){draft.proposals[key]=value;}
      else save(key,value,"voice");
    }
    this.render(); return true;
  }
  field(key) {
    const [label,type,autocomplete]=registrationFieldDefinitions[key]; const value=values()[key]||"";
    const error=draft.errors[key]; const filled=draft.sources[sourceKey(key)]==="voice";
    const attrs=`id="draft-${key}" name="${key}" data-draft-field="${key}" autocomplete="${autocomplete}" ${fieldRequired(key)?"required":""} aria-invalid="${Boolean(error)}" ${error?`aria-describedby="draft-${key}-error"`:""}`;
    return `<div class="draft-field ${filled?"voice-filled":""}"><label for="draft-${key}">${this.t(label)} <span>${fieldRequired(key)?"*":this.t("uiRegOptional")}</span></label>
      ${type==="select"?`<select ${attrs}><option value="">${this.t("uiRegSelect")}</option>${["government","private"].map(v=>`<option value="${v}" ${v===value?"selected":""}>${this.t(v === "government" ? "fieldGovernment" : "fieldPrivate")}</option>`).join("")}</select>`:`<input ${attrs} type="${type}" ${type==="tel"?'inputmode="tel"':""} maxlength="${key==="email"?254:120}" value="${escape(value)}">`}
      ${filled?`<small class="draft-voice-badge">${this.t("uiRegVoiceFilled")}</small>`:""}
      ${error?`<small class="field-error" id="draft-${key}-error">${this.t(error)}</small>`:""}
      ${Object.hasOwn(draft.proposals,key)?`<div class="draft-proposal"><small>${this.t("uiRegVoiceProposal")}: ${escape(draft.proposals[key])}</small><button type="button" data-accept-field="${key}">${this.t("uiRegApply")}</button><button type="button" data-reject-field="${key}">${this.t("uiRegKeep")}</button></div>`:""}</div>`;
  }
  render(focus=false) {
    const stage=this.querySelector('[data-registration-stage]'); if(!stage)return;
    const role=registrationRoles.find(item=>item.id===draft.role);
    this.dataset.stage=draft.stage;
    const heading=draft.stage==="roles"?"signupRoleTitle":draft.stage==="review"?"uiRegReview":"uiRegDetails";
    let body=`<div class="draft-step"><span>${this.t(draft.stage==="roles"?"uiRegStepOne":"uiRegStepTwo")}</span>${role?`<span class="draft-role-indicator">${icon(role.icon,15)}${this.t(role.label)}</span>`:""}</div><h2 tabindex="-1" class="draft-heading">${this.t(heading)}</h2>`;
    if(draft.stage==="roles") {
      body+=`<p class="draft-intro">${this.t("registrationRoleVoiceHelp")}</p>`;
    } else {
      body+=`<button type="button" class="text-link" data-flow-action="back">${icon("arrowLeft",16)}${this.t("uiRegBackRoles")}</button>`;
      if(draft.stage==="form") {
        const fields=this.fieldKeys();
        const personal=fields.filter(key=>commonRegistrationFields.includes(key));
        const professional=fields.filter(key=>!commonRegistrationFields.includes(key));
        body+=`<p class="draft-intro">${this.t("uiRegEditable")}</p><form data-draft-form novalidate>
          <section class="draft-section" aria-labelledby="draft-personal-title"><h3 id="draft-personal-title">${this.t("uiRegPersonalDetails")}</h3><div class="draft-fields">${personal.map(key=>this.field(key)).join("")}</div></section>
          ${professional.length?`<section class="draft-section" aria-labelledby="draft-professional-title"><h3 id="draft-professional-title">${this.t("uiRegProfessionalDetails")}</h3><div class="draft-fields">${professional.map(key=>this.field(key)).join("")}</div></section>`:""}
          ${Object.keys(draft.errors).length?`<p role="alert" class="form-error">${this.t("requiredMissing")}</p>`:""}${Object.keys(draft.proposals).length?`<p role="status">${this.t("uiRegResolve")}</p>`:""}<button type="submit" class="button button-primary draft-review-button">${this.t("uiRegReviewContinue")}${icon("arrow",18)}</button></form>`;
      }
      else body+=`<p class="draft-intro">${this.t(this.getAttribute("mode")==="application"?"roleApplicationReviewCopy":"accountReviewCopy")}</p><dl class="draft-review">${this.fieldKeys().map(key=>`<div><dt>${this.t(registrationFieldDefinitions[key][0])}</dt><dd>${escape(key==="organizationType"&&values()[key]?this.t(values()[key] === "government" ? "fieldGovernment" : "fieldPrivate"):values()[key]||"—")}</dd></div>`).join("")}</dl><button type="button" class="button button-secondary" data-flow-action="edit">${this.t("uiRegEdit")}</button><p class="notice notice-info">${this.t(draft.role==="citizen"?"uiRegCitizenHandoff":this.getAttribute("mode")==="application"?"roleApplicationPendingCopy":"uiRegProfessionalHandoff")}</p>`;
    }
    stage.innerHTML=`<div class="draft-slide">${body}</div>`;
    const handoff=this.querySelector('[data-registration-handoff]');
    if(handoff){handoff.hidden=draft.stage!=="review";
      if(!handoff.hidden)this.querySelectorAll('[data-signup-field]').forEach(input=>{input.value=values()[input.dataset.signupField]||"";input.dispatchEvent(new Event("input",{bubbles:true}));});
    }
    if(focus){const target=typeof focus==="string"?this.querySelector(`#draft-${focus}`):stage.querySelector('.draft-heading');target?.focus({preventScroll:true});}
  }
}
if(!customElements.get("registration-flow"))customElements.define("registration-flow",RegistrationFlow);
