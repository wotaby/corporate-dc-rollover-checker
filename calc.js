(function (root) {
  'use strict';
  var roundHalfUp = function (n) { return Math.sign(n) * Math.round(Math.abs(n)); };
  var DEFAULTS = { dcBalance: 1500000, currentAge: 32, pastDcMonths: 72, monthsSinceLoss: 1, autoLeaveYears: 5,
    hasNewCorpDc: false, newCorpDcEmployerContrib: 0, idecoMonthlyContrib: 20000, idecoAdminFeeMonthly: 0,
    investYears: 28, expectedReturnPct: 4.0, marginalTaxRatePct: 20.21, isIdecoIneligible: false };
  function calcStartAge(months, ageAtStart) {
    if (ageAtStart >= 60) return ageAtStart + 5;
    if (months >= 120) return 60; if (months >= 96) return 61; if (months >= 72) return 62;
    if (months >= 48) return 63; if (months >= 24) return 64; return 65;
  }
  function calc(inp) {
    var i = {}; for (var k in DEFAULTS) i[k] = (inp && inp[k] !== undefined) ? inp[k] : DEFAULTS[k];
    var r = {};
    r.isExpired6Months = i.monthsSinceLoss > 6;
    r.monthsLeft = Math.max(0, 6 - i.monthsSinceLoss);
    var maxMonthsTo60 = Math.max(0, (60 - i.currentAge) * 12);
    r.totalMonthsRouteA = i.pastDcMonths + maxMonthsTo60;
    r.totalMonthsRouteB = i.pastDcMonths + Math.max(0, maxMonthsTo60 - i.autoLeaveYears * 12);
    r.startAgeA = calcStartAge(r.totalMonthsRouteA, i.currentAge);
    r.startAgeB = calcStartAge(r.totalMonthsRouteB, i.currentAge);
    var autoInitFee = i.dcBalance > 0 ? 4348 : 0;
    var N = i.investYears * 12;
    var L = Math.min(N, i.autoLeaveYears * 12);
    r.autoInitFee = autoInitFee;
    r.autoMonthsCharged = Math.max(0, L - 3);
    r.autoMgmtFeeTotal = r.autoMonthsCharged * 98;
    r.autoReRolloverFee = i.dcBalance > 0 ? 550 : 0;
    r.autoDirectFeeTotal = Math.min(i.dcBalance, autoInitFee + r.autoMgmtFeeTotal + r.autoReRolloverFee);
    var rm = (i.expectedReturnPct / 100) / 12;
    var fv = function (n) { return Math.pow(1 + rm, n); };
    var an = function (n) { return rm === 0 ? n : ((Math.pow(1 + rm, n) - 1) / rm); };
    r.asset1 = i.hasNewCorpDc ? roundHalfUp(i.dcBalance * fv(N) + i.newCorpDcEmployerContrib * an(N)) : null;
    r.fee1 = 0; r.taxSaving1 = 0;
    var initFee2 = (i.dcBalance > 0 || i.idecoMonthlyContrib > 0) ? 2829 : 0;
    var monthlyFee2 = i.idecoMonthlyContrib > 0 ? (186 + i.idecoAdminFeeMonthly) : (66 + i.idecoAdminFeeMonthly);
    var initPrincipal2 = Math.max(0, i.dcBalance - initFee2);
    var netMonthly2 = i.idecoMonthlyContrib - monthlyFee2;
    r.asset2 = roundHalfUp(Math.max(0, initPrincipal2 * fv(N) + netMonthly2 * an(N)));
    r.fee2 = initFee2 + monthlyFee2 * N;
    var annualTaxSaving = roundHalfUp(i.idecoMonthlyContrib * 12 * (i.marginalTaxRatePct / 100));
    r.taxSaving2 = annualTaxSaving * i.investYears;
    var balAfterLeave = Math.max(0, i.dcBalance - r.autoDirectFeeTotal);
    var Nrem = Math.max(0, N - L);
    if (Nrem > 0) {
      var initPrincipal3 = Math.max(0, balAfterLeave - 2829);
      r.asset3 = roundHalfUp(Math.max(0, initPrincipal3 * fv(Nrem) + netMonthly2 * an(Nrem)));
      r.fee3 = r.autoDirectFeeTotal + 2829 + monthlyFee2 * Nrem;
      r.taxSaving3 = annualTaxSaving * Math.floor(Nrem / 12);
    } else { r.asset3 = balAfterLeave; r.fee3 = r.autoDirectFeeTotal; r.taxSaving3 = 0; }
    r.lifetimePenaltyGap = (r.asset2 + r.taxSaving2) - (r.asset3 + r.taxSaving3);
    r.idecoMaxLimit = i.hasNewCorpDc ? Math.max(0, 62000 - i.newCorpDcEmployerContrib) : 62000;
    r.overLimit = i.idecoMonthlyContrib > r.idecoMaxLimit;
    r.canWithdrawSmall = (!r.isExpired6Months) && (i.dcBalance <= 15000);
    r.canWithdrawSpecial = (i.currentAge < 60) && i.isIdecoIneligible && (i.pastDcMonths <= 60 || i.dcBalance <= 250000);
    r.bankWipeout = r.asset2 === 0 && i.dcBalance > 0;
    r.bankFeeAnnual = (monthlyFee2) * 12;
    return r;
  }
  var api = { calc: calc, roundHalfUp: roundHalfUp, calcStartAge: calcStartAge, DEFAULTS: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DcCalc = api;
})(typeof window !== 'undefined' ? window : this);
