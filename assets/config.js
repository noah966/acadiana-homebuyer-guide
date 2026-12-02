/* SITE CONFIG. Nothing here is a secret: this file ships to the browser.

   formEndpoint is the single place the Worker URL is set. Assign the public
   Cloudflare Worker URL (ending in /submit) to this one constant once the
   Worker is deployed. While the value is exactly WORKER_FORM_ENDPOINT, the
   form will not send anything. Do not put tokens or secrets in this file. */
window.SITE_CONFIG = {
  formEndpoint: "https://acadiana-homebuyer.acadiana-homebuyer.workers.dev/submit",
  /* Optional Cloudflare Turnstile *site* key (public). Leave empty to skip. */
  turnstileSiteKey: "0x4AAAAAAGdHws1tmvwsyO8P",
  consentVersion: "2026-12-02-v1"
};
