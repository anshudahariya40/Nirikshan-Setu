import { translate } from "../services/app-state.js";

export function showDialog({ language, title, body, confirmLabel, cancelLabel, onConfirm }) {
  const t = key => translate(key, language);
  const backdrop = document.createElement("div");
  backdrop.className = "dialog-backdrop";
  backdrop.innerHTML = `<section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <h2 id="dialog-title">${title}</h2><p>${body}</p>
    <div class="dialog-actions"><button class="button button-secondary" data-dismiss>${cancelLabel || t("close")}</button><button class="button button-primary" data-confirm>${confirmLabel}</button></div>
  </section>`;
  document.body.append(backdrop);
  const previousFocus = document.activeElement;
  const close = () => { backdrop.remove(); previousFocus?.focus?.(); };
  backdrop.querySelector("[data-dismiss]").addEventListener("click", close);
  backdrop.addEventListener("click", event => { if (event.target === backdrop) close(); });
  backdrop.addEventListener("keydown", event => {
    if (event.key === "Escape") close();
    if (event.key === "Tab") {
      const buttons = [...backdrop.querySelectorAll("button")];
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1).focus(); }
      else if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
    }
  });
  backdrop.querySelector("[data-confirm]").addEventListener("click", () => { close(); onConfirm?.(); });
  backdrop.querySelector("[data-dismiss]").focus();
  return close;
}
