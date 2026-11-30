const loginLinks = [...document.querySelectorAll('a[href="/#/login"]')];
const registerLinks = [...document.querySelectorAll('a[href="/#/register"]')];
const languagePickers = [...document.querySelectorAll("[data-public-language-picker]")];

languagePickers.forEach(select => {
  select.addEventListener("change", () => {
    const url = new URL(window.location.href);
    url.searchParams.set("lang", select.value);
    window.location.assign(`${url.pathname}${url.search}${url.hash}`);
  });
});

if (loginLinks.length) {
  const revealAuthLinks = () => {
    loginLinks.forEach(link => { link.hidden = false; });
    registerLinks.forEach(link => { link.hidden = false; });
  };

  fetch("/api/auth/me", { credentials: "same-origin", cache: "no-store" })
    .then(async response => {
      if (response.status === 401) {
        revealAuthLinks();
        return;
      }
      if (!response.ok) throw new Error("Could not verify the current account.");

      const user = await response.json();
      const roles = new Set(["citizen", "inspector", "contractor", "supervisor", "worker", "municipal_officer"]);
      let role = "";
      try {
        const key = `nirikshan-ai-p0:user:${encodeURIComponent(user.sub)}`;
        const state = JSON.parse(localStorage.getItem(key) || "null");
        const profile = state?.profiles?.find(item => item.id === state.activeProfileId);
        if (roles.has(profile?.role)) role = profile.role;
      } catch (error) {
        console.error("Could not load the saved dashboard profile.", error);
      }

      const destination = role ? `/#/home/${role}` : "/#/welcome";
      const hindi = document.documentElement.lang === "hi";
      const label = hindi ? "डैशबोर्ड" : "Dashboard";
      document.querySelectorAll("[data-auth-dashboard-copy]").forEach(copy => {
        copy.textContent = hindi
          ? "शुरू करने के लिए डैशबोर्ड खोलें या डेमो देखें।"
          : "Open your dashboard to get started, or explore the demonstration.";
      });
      loginLinks.forEach(link => {
        link.href = destination;
        link.textContent = label;
        link.setAttribute("aria-label", label);
        link.hidden = false;
      });
      registerLinks.forEach(link => { link.hidden = true; });
    })
    .catch(error => {
      console.error("Could not check the current account for page navigation.", error);
      revealAuthLinks();
    });
}
