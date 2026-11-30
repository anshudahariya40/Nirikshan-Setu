import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { icon } from "../utils/dom.js";

const workerView = (view, taskId = "") => `#/workspace/worker/navigation?view=${view}${taskId ? `&taskId=${encodeURIComponent(taskId)}` : ""}`;
const statusNames = {
  Assigned: ["Assigned", "सौंपा गया"],
  "In Progress": ["In progress", "प्रगति पर"],
  Resolved: ["Completed", "पूरा हुआ"],
  Verified: ["Verified", "सत्यापित"],
  "Under Review": ["Under review", "समीक्षाधीन"],
  Reported: ["Reported", "दर्ज"]
};

function copy(language) {
  return language === "hi" ? {
    dashboard: "कार्यकर्ता डैशबोर्ड", greeting: "आज आपको कौन-सा काम सौंपा गया है?",
    voiceLead: "आज के काम सुनने के लिए बोलें या कोई कार्रवाई चुनें।",
    ready: "सुनने के लिए तैयार", disabledVoice: "माइक्रोफ़ोन बंद है", listening: "सुन रहा है",
    listen: "बोलना शुरू करें", today: "आज के कार्य",
    assigned: "सौंपा गया काम", start: "काम शुरू करें", progress: "प्रगति अपडेट करें",
    evidence: "साक्ष्य अपलोड करें", history: "कार्य इतिहास", settings: "सेटिंग",
    priority: "प्राथमिकता वाले कार्य", deadline: "समय-सीमा", viewTask: "कार्य देखें",
    location: "स्थान", instructions: "निर्देश", status: "स्थिति", supervisor: "पर्यवेक्षक",
    taskType: "कार्य का प्रकार", emptyTitle: "अभी कोई सौंपा गया कार्य उपलब्ध नहीं है",
    emptyBody: "सौंपे गए कार्य अधिकृत कार्य सेवा से उपलब्ध होंगे।",
    noToday: "आज की समय-सीमा वाला कोई कार्य उपलब्ध नहीं है।",
    noHistory: "अभी कोई पूर्ण कार्य उपलब्ध नहीं है।",
    taskDetails: "कार्य विवरण", chooseTask: "विवरण देखने के लिए सौंपा गया कार्य चुनें।",
    progressTitle: "कार्य प्रगति", progressNotes: "प्रगति नोट्स",
    progressPrompt: "काम की प्रगति बोलें या नीचे लिखें…",
    progressUnavailable: "प्रगति नोट्स और सबमिशन सेवा अभी जुड़ी नहीं है। कोई बदलाव सबमिट नहीं किया गया।",
    statusUnavailable: "कार्य स्थिति अधिकृत कार्य सेवा से अपडेट होगी।",
    evidenceTitle: "कार्य के फोटो और साक्ष्य", before: "पहले", after: "बाद में",
    evidenceUnavailable: "कार्य साक्ष्य अपलोड सेवा अभी जुड़ी नहीं है।",
    noEvidence: "इस कार्य के लिए कोई साक्ष्य उपलब्ध नहीं है。",
    government: "सरकारी अवसंरचना", private: "निजी अवसंरचना",
    task: "कार्य", viewAssigned: "सौंपे गए कार्य देखें", verified: "सत्यापन स्थिति",
    notProvided: "उपलब्ध नहीं", recordScope: "यह पृष्ठ केवल इस खाते में उपलब्ध कार्य रिकॉर्ड दिखाता है।",
    quickActions: "त्वरित कार्रवाई", completed: "पूर्ण कार्य", dueToday: "आज देय",
    noReport: "इस कार्य से जुड़ी रिपोर्ट उपलब्ध नहीं है।",
    selectTask: "पहले सौंपा गया कार्य खोलें।", updateStatus: "स्थिति चुनें",
    submitProgress: "प्रगति सबमिट करें", addBefore: "पहले की फ़ोटो जोड़ें",
    addAfter: "बाद की फ़ोटो जोड़ें", unavailable: "अभी उपलब्ध नहीं", demo: "डेमो मोड",
    highPriority: "उच्च प्राथमिकता"
  } : {
    dashboard: "Worker Dashboard", greeting: "What work is assigned to you today?",
    voiceLead: "Ask to hear today's work, or choose an action below.",
    ready: "Ready to listen", disabledVoice: "Microphone disabled", listening: "Listening",
    listen: "Start voice input", today: "Today's Tasks",
    assigned: "Assigned Work", start: "Start Work", progress: "Update Progress",
    evidence: "Upload Evidence", history: "Work History", settings: "Settings",
    priority: "Priority tasks", deadline: "Deadline", viewTask: "View Task",
    location: "Location", instructions: "Instructions", status: "Status", supervisor: "Supervisor",
    taskType: "Work type", emptyTitle: "No assigned tasks are available",
    emptyBody: "Assigned tasks will appear when the authorized work service is connected.",
    noToday: "No tasks with a deadline today are available.",
    noHistory: "No completed tasks are available yet.",
    taskDetails: "Task details", chooseTask: "Choose an assigned task to view its details.",
    progressTitle: "Update work progress", progressNotes: "Progress notes",
    progressPrompt: "Speak or type your progress notes…",
    progressUnavailable: "Progress-note submission is not connected. No changes were submitted.",
    statusUnavailable: "Task status updates require the authorized work service.",
    evidenceTitle: "Task photos and evidence", before: "Before", after: "After",
    evidenceUnavailable: "Task evidence upload is not connected.",
    noEvidence: "No evidence is available for this task.",
    government: "Government infrastructure", private: "Private infrastructure",
    task: "Task", viewAssigned: "View assigned work", verified: "Verification status",
    notProvided: "Not provided", recordScope: "Only work records available to this account are shown.",
    quickActions: "Quick actions", completed: "Completed", dueToday: "Due today",
    noReport: "The linked report for this task is unavailable.",
    selectTask: "Open an assigned task first.", updateStatus: "Select a status",
    submitProgress: "Submit progress", addBefore: "Add before photo",
    addAfter: "Add after photo", unavailable: "Not available yet", demo: "Demo mode",
    highPriority: "High priority"
  };
}

function Icon({ name, size = 20 }) {
  return <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: icon(name, size) }} />;
}

function WorkIllustration() {
  return <svg className="worker-task-illustration" viewBox="0 0 360 190" role="img" aria-label="Field worker at an infrastructure site">
    <rect width="360" height="190" rx="14" fill="#f3ead8" />
    <path d="M0 145h360v45H0z" fill="#d9e8df" />
    <path d="M28 142V68l48 16v58m207 0V52l45-17v107" fill="#163649" />
    <path d="M42 92h15v14H42zm0 25h15v14H42zm252-40h13v13h-13zm0 25h13v13h-13z" fill="#e6a334" />
    <path d="M117 149 155 79l38 70" fill="none" stroke="#087f72" strokeWidth="8" strokeLinecap="round" />
    <path d="M137 113h36m-46 18h56" stroke="#087f72" strokeWidth="5" />
    <circle cx="221" cy="69" r="13" fill="#bf7930" />
    <path d="m207 62 14-13 15 13z" fill="#e6a334" />
    <path d="m212 82-8 39 21 3 8-39z" fill="#087f72" />
    <path d="m210 92-20 23m34-20 21 14" stroke="#163649" strokeWidth="7" strokeLinecap="round" />
    <path d="m208 122-13 29m29-27 8 27" stroke="#163649" strokeWidth="7" strokeLinecap="round" />
    <path d="M268 141v-56m-8 0h16m-8 0v-12" stroke="#bf7930" strokeWidth="4" />
    <circle cx="268" cy="69" r="7" fill="#e6a334" />
  </svg>;
}

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function statusLabel(status, text, language) {
  return statusNames[status]?.[language === "hi" ? 1 : 0] || status || text.notProvided;
}

function taskReport(order, reports) {
  return reports.find(report => report.id === order.reportId) || null;
}

function TaskCard({ order, reports, text, language }) {
  const report = taskReport(order, reports);
  const title = report?.issue || report?.category || order.title || `${text.task} ${order.id}`;
  const location = report?.location || order.location || text.notProvided;
  const priority = ["High", "Critical"].includes(report?.severity);
  return <article className="worker-task-card">
    <div className="worker-task-art"><WorkIllustration /></div>
    <div className="worker-task-copy">
      <div className="worker-task-topline">
        <span className={`worker-priority ${priority ? "is-high" : ""}`}>{priority ? text.highPriority : report?.severity || text.task}</span>
        <span><Icon name="briefcase" size={15} />{text.deadline}: {order.dueDate || text.notProvided}</span>
      </div>
      <h3>{title}</h3>
      <p className="worker-task-location"><Icon name="pin" size={16} />{location}</p>
      <p className="worker-task-instructions">{order.instructions || report?.description || ""}</p>
      <a className="button button-primary worker-task-action" href={workerView("task", order.id)}>{text.viewTask}<Icon name="arrow" size={16} /></a>
    </div>
  </article>;
}

function TaskList({ orders, reports, text, language, emptyMessage }) {
  if (!orders.length) return <section className="worker-empty-state">
    <Icon name="briefcase" size={28} /><h2>{emptyMessage}</h2><p>{text.emptyBody}</p>
  </section>;
  return <div className="worker-task-list">{orders.map(order =>
    <TaskCard key={order.id} order={order} reports={reports} text={text} language={language} />
  )}</div>;
}

function PageHeading({ title, description }) {
  return <header className="worker-page-heading"><div><p className="worker-eyebrow">FIELD WORK</p><h1>{title}</h1><p>{description}</p></div></header>;
}

function Dashboard({ orders, reports, voiceState, voiceEnabled, text, language, onAction }) {
  const today = todayKey();
  const dueToday = orders.filter(order => order.dueDate === today).length;
  const completed = orders.filter(order => ["Resolved", "Verified"].includes(taskReport(order, reports)?.status)).length;
  const priorityOrders = [...orders].sort((a, b) => {
    const rank = order => ["Critical", "High"].includes(taskReport(order, reports)?.severity) ? 0 : 1;
    return rank(a) - rank(b) || String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
  }).slice(0, 3);
  const quickActions = [
    [workerView("today"), text.today, "briefcase", "worker-action-amber"],
    [workerView("assigned"), text.assigned, "clipboard", "worker-action-yellow"],
    [orders[0] ? workerView("task", orders[0].id) : workerView("assigned"), text.start, "arrow", "worker-action-rust"],
    [workerView("progress"), text.progress, "repeat", "worker-action-yellow"],
    [workerView("evidence"), text.evidence, "camera", "worker-action-blue"],
    [workerView("history"), text.history, "clipboard", "worker-action-blue"]
  ];
  return <section className="civic-home worker-dashboard" aria-label={text.dashboard}>
    <section className="civic-hero worker-voice-hero" data-voice-state={voiceState}>
      <div className="civic-hero-tools"><span className="civic-status">{!voiceEnabled ? text.disabledVoice : voiceState === "listening" ? text.listening : text.ready}</span></div>
      <div className="civic-voice-stage">
        <span className="civic-wave" aria-hidden="true">{[14, 24, 34, 20, 12, 24].map((height, index) => <i key={index} style={{ "--bar": `${height}px`, "--bar-index": index }} />)}</span>
        <button className="civic-mic" type="button" data-worker-voice-button
          onClick={() => onAction({ dataset: { action: "listen-public-voice" } })}
          disabled={!voiceEnabled || ["requesting", "processing", "speaking"].includes(voiceState)}
          aria-label={text.listen} aria-pressed={voiceState === "listening"}>
          <span className="civic-mic-glow" /> <Icon name="mic" size={48} />
        </button>
        <span className="civic-wave" aria-hidden="true">{[12, 24, 20, 34, 24, 14].map((height, index) => <i key={index} style={{ "--bar": `${height}px`, "--bar-index": index }} />)}</span>
      </div>
      <h1 className="civic-greeting">{text.greeting}</h1>
      <p className="worker-voice-lead">{text.voiceLead}</p>
    </section>
    <section className="worker-dashboard-content">
      <div className="worker-stat-row">
        <article><span>{text.dueToday}</span><strong>{dueToday}</strong></article>
        <article><span>{text.assigned}</span><strong>{orders.length}</strong></article>
        <article><span>{text.completed}</span><strong>{completed}</strong></article>
      </div>
      <section className="worker-quick-section"><h2>{text.quickActions}</h2><div className="worker-quick-grid">
        {quickActions.map(([href, label, glyph, style]) => <a key={label} className={`worker-quick-action ${style}`} href={href}>
          <span><Icon name={glyph} size={20} /></span><strong>{label}</strong><Icon name="arrow" size={16} />
        </a>)}
      </div></section>
      <section className="worker-priority-section">
        <div className="worker-section-heading"><h2>{text.priority}</h2><a href={workerView("assigned")}>{text.viewAssigned}<Icon name="arrow" size={15} /></a></div>
        {orders.length ? <TaskList orders={priorityOrders} reports={reports} text={text} language={language} emptyMessage={text.emptyTitle} />
          : <section className="worker-empty-state"><Icon name="briefcase" size={28} /><h2>{text.emptyTitle}</h2><p>{text.emptyBody}</p><small>{text.recordScope}</small></section>}
      </section>
    </section>
  </section>;
}

function TaskDetails({ order, report, language, text, onAction }) {
  if (!order) return <section className="worker-empty-state"><Icon name="briefcase" size={28} /><h2>{text.selectTask}</h2><p>{text.emptyBody}</p><a className="button button-secondary" href={workerView("assigned")}>{text.viewAssigned}</a></section>;
  const status = report?.status || order.status;
  const canStart = status === "Assigned" || status === "In Progress";
  const sector = String(report?.infrastructureType || order.infrastructureType || report?.sector || order.sector || "").toLowerCase();
  const taskType = sector === "private" ? text.private
    : sector === "government" || sector === "public" ? text.government : text.notProvided;
  return <article className="worker-detail-card">
    <WorkIllustration />
    <div className="worker-detail-title"><div><span className="worker-priority">{report?.severity || text.task}</span><h2>{report?.issue || report?.category || order.title || order.id}</h2></div><span className="worker-status">{statusLabel(status, text, language)}</span></div>
    <dl className="worker-detail-grid">
      <div><dt>{text.location}</dt><dd>{report?.location || order.location || text.notProvided}</dd></div>
      <div><dt>{text.deadline}</dt><dd>{order.dueDate || text.notProvided}</dd></div>
      <div><dt>{text.taskType}</dt><dd>{taskType}</dd></div>
      <div><dt>{text.supervisor}</dt><dd>{order.supervisorName || report?.supervisorName || report?.assignedBy || text.notProvided}</dd></div>
      <div><dt>{text.status}</dt><dd>{statusLabel(status, text, language)}</dd></div>
      <div><dt>{text.instructions}</dt><dd>{order.instructions || report?.description || text.notProvided}</dd></div>
    </dl>
    {!report && <p className="worker-integration-note">{text.noReport}</p>}
    {canStart && report
      ? <button className="button button-primary" type="button" onClick={() => onAction({ dataset: { action: "worker-start-task", taskId: order.id } })}>{text.start}<Icon name="arrow" size={16} /></button>
      : <p className="worker-integration-note">{text.statusUnavailable}</p>}
  </article>;
}

function ProgressPage({ order, report, language, text }) {
  const currentStatus = report?.status || order?.status || "";
  const options = currentStatus === "Assigned" ? ["In Progress"]
    : currentStatus === "In Progress" ? ["Resolved"] : [];
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState(options[0] || "");
  return <>
    <PageHeading title={text.progress} description={text.progressTitle} />
    {order && report ? <section className="worker-progress-form">
      <div className="worker-current-task"><span>{text.task}</span><strong>{report.issue || report.category || order.id}</strong><small>{order.id} · {report.location || order.location || text.notProvided}</small></div>
      <label className="field" htmlFor="worker-progress-notes">{text.progressNotes}
        <textarea id="worker-progress-notes" rows="5" value={notes} onChange={event => setNotes(event.target.value)} placeholder={text.progressPrompt} required />
      </label>
      <label className="field" htmlFor="worker-progress-status">{text.updateStatus}
        <select id="worker-progress-status" value={status} onChange={event => setStatus(event.target.value)} required>
          {options.map(value => <option key={value} value={value}>{statusLabel(value, text, language)}</option>)}
        </select>
      </label>
      <p className="worker-integration-note">{text.progressUnavailable}</p>
      <button className="button button-primary" type="button" disabled>{text.submitProgress}</button>
    </section> : <section className="worker-empty-state"><Icon name="road" size={28} /><h2>{text.selectTask}</h2><p>{text.emptyBody}</p><a className="button button-secondary" href={workerView("assigned")}>{text.viewAssigned}</a></section>}
  </>;
}

function EvidencePage({ order, report, text }) {
  const evidence = report?.evidence || [];
  return <>
    <PageHeading title={text.evidence} description={text.evidenceTitle} />
    {order && report ? <section className="worker-evidence-panel">
      <div className="worker-current-task"><span>{text.task}</span><strong>{report.issue || report.category || order.id}</strong><small>{order.id}</small></div>
      <p className="worker-integration-note">{text.evidenceUnavailable}</p>
      <div className="worker-before-after">
        <section><h2>{text.before}</h2><div className="worker-evidence-empty"><Icon name="camera" size={24} /><span>{text.unavailable}</span></div><button className="button button-secondary" type="button" disabled>{text.addBefore}</button></section>
        <section><h2>{text.after}</h2><div className="worker-evidence-empty"><Icon name="camera" size={24} /><span>{text.unavailable}</span></div><button className="button button-secondary" type="button" disabled>{text.addAfter}</button></section>
      </div>
      {evidence.length ? <>
        <div className="worker-attachment-preview">{evidence.filter(item => item.dataUrl).map((item, index) => <figure key={item.name || index}>
          <img src={item.dataUrl} alt={item.name || text.evidence} /><figcaption>{item.name || text.evidence}</figcaption>
        </figure>)}</div>
        <ul className="worker-attachment-list">{evidence.map((item, index) => <li key={item.name || index}><Icon name="file" size={17} /><span>{item.name || text.evidence}</span></li>)}</ul>
      </> : <p className="worker-no-evidence">{text.noEvidence}</p>}
    </section> : <section className="worker-empty-state"><Icon name="camera" size={28} /><h2>{text.selectTask}</h2><p>{text.emptyBody}</p><a className="button button-secondary" href={workerView("assigned")}>{text.viewAssigned}</a></section>}
  </>;
}

function HistoryPage({ orders, reports, language, text }) {
  const completed = orders.filter(order => ["Resolved", "Verified"].includes(taskReport(order, reports)?.status));
  if (!completed.length) return <><PageHeading title={text.history} description={text.recordScope} /><section className="worker-empty-state"><Icon name="clipboard" size={28} /><h2>{text.noHistory}</h2><p>{text.emptyBody}</p></section></>;
  return <><PageHeading title={text.history} description={text.recordScope} /><div className="worker-history-list">
    {completed.map(order => {
      const report = taskReport(order, reports);
      const verification = report?.verificationStatus || (report?.status === "Verified" ? statusLabel("Verified", text, language) : text.notProvided);
      return <article key={order.id} className="worker-history-card"><span className="worker-history-icon"><Icon name="check" size={20} /></span>
        <div><h2>{report?.issue || report?.category || order.id}</h2><p>{report?.location || order.location || text.notProvided}</p>
          <small>{text.completed}: {report?.updatedAt || report?.createdAt || order.dueDate || text.notProvided}</small>
          <small>{text.verified}: {verification}</small></div>
        <span className="worker-status">{statusLabel(report.status, text, language)}</span>
      </article>;
    })}
  </div></>;
}

function WorkerPage({ language, route, workOrders, reports, voiceState, voiceEnabled, demoMode, onAction }) {
  const text = copy(language);
  const orders = Array.isArray(workOrders) ? workOrders : [];
  const availableReports = Array.isArray(reports) ? reports : [];
  const taskId = route.match(/^worker\/(?:task|progress|evidence)\/(.+)$/)?.[1];
  const order = taskId ? orders.find(item => item.id === decodeURIComponent(taskId)) : null;
  const report = order ? taskReport(order, availableReports) : null;
  let content;

  if (route === "home/worker") {
    content = <Dashboard orders={orders} reports={availableReports} voiceState={voiceState} voiceEnabled={voiceEnabled} text={text} language={language} onAction={onAction} />;
  } else if (route === "worker/today") {
    content = <><PageHeading title={text.today} description={text.recordScope} /><TaskList orders={orders.filter(item => item.dueDate === todayKey())} reports={availableReports} text={text} language={language} emptyMessage={text.noToday} /></>;
  } else if (route === "worker/assigned") {
    content = <><PageHeading title={text.assigned} description={text.recordScope} /><TaskList orders={orders} reports={availableReports} text={text} language={language} emptyMessage={text.emptyTitle} /></>;
  } else if (route.startsWith("worker/task/")) {
    content = <><PageHeading title={text.taskDetails} description={text.recordScope} /><TaskDetails order={order} report={report} language={language} text={text} onAction={onAction} /></>;
  } else if (route.startsWith("worker/progress")) {
    content = <ProgressPage order={order} report={report} language={language} text={text} />;
  } else if (route.startsWith("worker/evidence")) {
    content = <EvidencePage order={order} report={report} text={text} />;
  } else {
    content = <HistoryPage orders={orders} reports={availableReports} language={language} text={text} />;
  }

  return <>{demoMode && <p className="notice notice-info">{text.demo}</p>}{content}</>;
}

let root;
export function mountWorkerDashboard(element, props) {
  if (!element) return;
  root?.unmount();
  root = createRoot(element);
  root.render(<WorkerPage {...props} />);
}

export function unmountWorkerDashboard() {
  root?.unmount();
  root = undefined;
}
