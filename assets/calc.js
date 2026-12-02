/* Pure calculation + validation helpers. No DOM, no network, no AI. Works in browsers and in Node (tests). */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.BSCalc = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var HOMESTART_ASSIST_PCT = 4; // LHC: assistance = 4% of the original first-mortgage principal (lhc.la.gov/homestartassist)

  function num(v) { var n = typeof v === "number" ? v : parseFloat(String(v).replace(/[$,%\s,]/g, "")); return isFinite(n) ? n : NaN; }
  function round2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }

  /* Standard fixed-rate amortization: P * r / (1 - (1+r)^-n), r = monthly rate, n = months. 0% rate => P / n. */
  function monthlyPI(loan, annualRatePct, years) {
    var n = Math.round(years * 12);
    if (loan <= 0) return 0;
    var r = annualRatePct / 100 / 12;
    if (r === 0) return loan / n;
    return (loan * r) / (1 - Math.pow(1 + r, -n));
  }

  /* opts: price, downMode ('percent'|'dollar'), down, ratePct, years, taxRatePct (annual % of price),
     insuranceAnnual ($/yr), miPct (annual % of loan, applied only when down payment < 20%), hoaMonthly ($/mo),
     useAssist (bool: apply HomeStart Assist 4% to the cash needed). Returns {error} or a result object. */
  function calculate(opts) {
    var price = num(opts.price), down = num(opts.down), rate = num(opts.ratePct), years = num(opts.years);
    var taxRate = num(opts.taxRatePct), ins = num(opts.insuranceAnnual), mi = num(opts.miPct), hoa = num(opts.hoaMonthly);
    if (isNaN(taxRate)) taxRate = 0; if (isNaN(ins)) ins = 0; if (isNaN(mi)) mi = 0; if (isNaN(hoa)) hoa = 0;
    if (!(price > 0)) return { error: "Enter a home price greater than $0." };
    if (isNaN(down) || down < 0) return { error: "Enter a down payment of $0 or more." };
    var downAmt = opts.downMode === "dollar" ? down : price * down / 100;
    if (downAmt > price) return { error: "Down payment cannot be more than the home price." };
    if (isNaN(rate) || rate < 0 || rate > 25) return { error: "Enter an interest rate between 0% and 25%." };
    if ([10, 15, 20, 25, 30].indexOf(years) < 0) return { error: "Choose a loan term of 10, 15, 20, 25 or 30 years." };
    if (taxRate < 0 || taxRate > 10) return { error: "Property tax rate should be between 0% and 10%." };
    if (ins < 0 || mi < 0 || mi > 5 || hoa < 0) return { error: "Insurance, mortgage insurance and HOA amounts cannot be negative (mortgage insurance up to 5%)." };

    var loan = price - downAmt;
    var downPct = price ? downAmt / price * 100 : 0;
    var pi = monthlyPI(loan, rate, years);
    var tax = price * taxRate / 100 / 12;
    var insMo = ins / 12;
    var miMo = downPct < 20 ? loan * mi / 100 / 12 : 0;
    var total = pi + tax + insMo + miMo + hoa;
    var assist = opts.useAssist ? loan * HOMESTART_ASSIST_PCT / 100 : 0;
    var cashDown = Math.max(0, downAmt - assist);
    return {
      price: round2(price), downPayment: round2(downAmt), downPct: round2(downPct), loanAmount: round2(loan),
      principalAndInterest: round2(pi), propertyTax: round2(tax), homeInsurance: round2(insMo),
      mortgageInsurance: round2(miMo), hoa: round2(hoa), totalMonthly: round2(total),
      assistance: round2(assist), cashTowardDownAfterAssistance: round2(cashDown),
      assistanceExceedsDown: assist > downAmt, miApplied: downPct < 20 && mi > 0
    };
  }

  /* ---- inquiry form validation (client side; the server/Worker validates again) ---- */
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function phoneDigits(p) { var d = String(p || "").replace(/\D/g, ""); if (d.length === 11 && d[0] === "1") d = d.slice(1); return d; }
  var FORBIDDEN = /\b(ssn|social security|credit score|income|salary|date of birth|dob)\b/i;

  function validateLead(f) {
    var errs = [];
    if (!f.name || String(f.name).trim().length < 2) errs.push("Enter your name.");
    if (!EMAIL.test(String(f.email || "").trim())) errs.push("Enter a valid email address.");
    var consentPhone = !!f.consent_phone, consentText = !!f.consent_text, consentEmail = !!f.consent_email;
    if (!(consentPhone || consentText || consentEmail)) errs.push("Check at least one way Noah may contact you.");
    if ((consentPhone || consentText) && phoneDigits(f.phone).length !== 10) errs.push("Enter a 10-digit phone number to be contacted by phone or text.");
    if (f.phone && String(f.phone).trim() && phoneDigits(f.phone).length !== 10) errs.push("Phone number should be 10 digits.");
    ["timeline", "area", "price_range", "first_time"].forEach(function (k) { if (!f[k]) errs.push("Choose an option for " + k.replace("_", " ") + "."); });
    if (f.first_time && ["yes", "no"].indexOf(f.first_time) < 0) errs.push("First-time buyer must be yes or no.");
    if (f.notes && FORBIDDEN.test(String(f.notes))) errs.push("Please do not include SSN, income or credit details here.");
    if (f.website) errs.push("spam"); // honeypot field must stay empty
    return { ok: errs.length === 0, errors: errs };
  }

  return { calculate: calculate, monthlyPI: monthlyPI, validateLead: validateLead, phoneDigits: phoneDigits, HOMESTART_ASSIST_PCT: HOMESTART_ASSIST_PCT };
});
