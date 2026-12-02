/* DOM wiring only. All math and validation live in calc.js (tested). No analytics, no storage, no AI. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var money = function (n) { return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var money0 = function (n) { return "$" + Math.round(n).toLocaleString("en-US"); };

  /* ---------- calculator ---------- */
  function readCalc() {
    return { price: $("c-price").value, down: $("c-down").value, downMode: $("c-mode").value, ratePct: $("c-rate").value,
      years: $("c-years").value, taxRatePct: $("c-tax").value, insuranceAnnual: $("c-ins").value, miPct: $("c-mi").value,
      hoaMonthly: $("c-hoa").value, useAssist: $("c-assist").checked };
  }
  function runCalc() {
    var r = BSCalc.calculate(readCalc()), err = $("c-err"), out = $("c-out");
    if (r.error) { err.textContent = r.error; err.hidden = false; out.hidden = true; return; }
    err.hidden = true; out.hidden = false;
    $("o-total").textContent = money0(r.totalMonthly);
    $("o-loan").textContent = money0(r.loanAmount); $("o-down").textContent = money0(r.downPayment); $("o-pct").textContent = r.downPct;
    $("o-pi").textContent = money(r.principalAndInterest); $("o-tax").textContent = money(r.propertyTax);
    $("o-ins").textContent = money(r.homeInsurance); $("o-mi").textContent = money(r.mortgageInsurance); $("o-hoa").textContent = money(r.hoa);
    var on = !!$("c-assist").checked;
    ["o-as-l", "o-as", "o-cash-l", "o-cash", "o-as-note"].forEach(function (id) { $(id).hidden = !on; });
    if (on) { $("o-as").textContent = money0(r.assistance); $("o-cash").textContent = money0(r.cashTowardDownAfterAssistance); }
  }
  $("c-go").addEventListener("click", runCalc);
  ["c-price", "c-down", "c-rate", "c-tax", "c-ins", "c-mi", "c-hoa"].forEach(function (id) { $(id).addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); runCalc(); } }); });
  ["c-mode", "c-years", "c-assist"].forEach(function (id) { $(id).addEventListener("change", runCalc); });

  /* ---------- inquiry form ---------- */
  var cfg = window.SITE_CONFIG || {};
  var live = cfg.formEndpoint && cfg.formEndpoint.indexOf("WORKER_FORM_ENDPOINT") === -1 && cfg.formEndpoint.indexOf("PLACEHOLDER") === -1 && /^https:\/\//.test(cfg.formEndpoint);
  if (!live) $("f-dev").hidden = false;
  if (live && cfg.turnstileSiteKey) {
    var s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js"; s.async = true; document.head.appendChild(s);
    var d = document.createElement("div"); d.className = "cf-turnstile"; d.setAttribute("data-sitekey", cfg.turnstileSiteKey); $("f-turnstile").appendChild(d);
  }
  function utm() {
    var p = new URLSearchParams(location.search), o = {};
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"].forEach(function (k) { if (p.get(k)) o[k] = p.get(k).slice(0, 100); });
    return o;
  }
  function collect() {
    return {
      name: $("f-name").value.trim(), email: $("f-email").value.trim(), phone: $("f-phone").value.trim(), timeline: $("f-timeline").value,
      area: $("f-area").value, price_range: $("f-price").value, first_time: $("f-first").value, notes: $("f-notes").value.trim(),
      website: $("f-website").value, consent_phone: $("f-cp").checked, consent_text: $("f-ct").checked, consent_email: $("f-ce").checked
    };
  }
  $("lead").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("f-err"), ok = $("f-ok"); err.hidden = true; ok.hidden = true;
    var lead = collect(), v = BSCalc.validateLead(lead);
    if (!v.ok) { if (lead.website) return; err.textContent = v.errors.join(" "); err.hidden = false; return; }
    if (!live) { err.textContent = "This prototype form is not connected yet, so nothing was sent."; err.hidden = false; return; }
    var payload = Object.assign({}, lead, {
      source: "first-time-buyer-guide", page_url: location.href.split("#")[0], referrer: document.referrer || "", submitted_at_client: new Date().toISOString(),
      consent_version: cfg.consentVersion,
      consent_text_shown: { phone: $("t-cp").textContent.trim(), text: $("t-ct").textContent.trim(), email: $("t-ce").textContent.trim() },
      utm: utm(), turnstile_token: (document.querySelector("[name=cf-turnstile-response]") || {}).value || ""
    });
    delete payload.website;
    var btn = $("f-send"); btn.disabled = true; btn.textContent = "Sending...";
    fetch(cfg.formEndpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
      .then(function (r) { if (!r.ok) throw new Error("bad status"); return r.json().catch(function () { return {}; }); })
      .then(function () { ok.textContent = "Thanks. Your request was sent. Noah will reach out using only the ways you checked."; ok.hidden = false; $("lead").reset(); })
      .catch(function () { err.textContent = "Sorry, that did not go through. Please call (337) 339-3187 or email noah@keatyrealestate.com."; err.hidden = false; })
      .then(function () { btn.disabled = false; btn.textContent = "Send my request"; });
  });
  runCalc();
})();
