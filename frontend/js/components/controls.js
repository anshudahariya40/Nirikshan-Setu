export function button(label, { kind = "primary", attrs = "", iconMarkup = "" } = {}) {
  return `<button class="button button-${kind}" ${attrs}>${iconMarkup}${label}</button>`;
}

export function formField(label, id, { hint = "", type = "text", value = "" } = {}) {
  return `<label class="field" for="${id}">${label}<input id="${id}" name="${id}" type="${type}" value="${value}" ${hint ? `aria-describedby="${id}-hint"` : ""}>${hint ? `<span class="field-hint" id="${id}-hint">${hint}</span>` : ""}</label>`;
}
