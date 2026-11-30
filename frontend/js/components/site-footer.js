import { translate } from "../services/app-state.js";

export function siteFooter(language) {
  const t = key => translate(key, language);
  return `<footer class="site-footer">
    <div class="site-footer-voice">
      <span class="site-footer-wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
      <p class="site-footer-copy"><strong>${t("tagline")}</strong><span>${t("premiumVoiceTitle")}</span></p>
    </div>
    <p class="site-footer-note">${t("footerPrototype")} · ${t("footerScope")}</p>
  </footer>`;
}
