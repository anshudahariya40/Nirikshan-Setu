export function toast(message) {
  const region = document.querySelector("#toast-region");
  if (!region) return;
  const item = document.createElement("div");
  item.className = "toast";
  item.textContent = message;
  region.append(item);
  window.setTimeout(() => item.remove(), 3600);
}

export function emptyState(title, message) {
  return `<section class="empty-state"><strong>${title}</strong><span>${message}</span></section>`;
}

export function loadingState(label = "Loading") {
  return `<section class="loading-state" role="status"><strong>${label}</strong><span aria-hidden="true">···</span></section>`;
}
