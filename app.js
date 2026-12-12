(function () {
  'use strict';
  var KEY = 'corporate_dc_rollover_checker_v1';
  var D = DcCalc.DEFAULTS;
  var NUM = ['dcBalance','currentAge','pastDcMonths','monthsSinceLoss','autoLeaveYears','newCorpDcEmployerContrib','idecoMonthlyContrib','idecoAdminFeeMonthly','investYears','expectedReturnPct','marginalTaxRatePct'];
  var CHK = ['hasNewCorpDc','isIdecoIneligible'];
  var PRESETS = {
    standard: {},
    newdc: { hasNewCorpDc: true, newCorpDcEmployerContrib: 25000, idecoMonthlyContrib: 37000 },
    blank: { dcBalance: 1000000, idecoMonthlyContrib: 0, autoLeaveYears: 3, investYears: 25 },
    age50: { currentAge: 53, pastDcMonths: 48, autoLeaveYears: 3, investYears: 7 }
  };
  var $ = function (id) { return document.getElementById(id); };
  var yen = function (n) { return Math.round(n).toLocaleString('ja-JP') + '円'; };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  function read() {
    var o = {};
    NUM.forEach(function (k) { var v = parseFloat($(k).value); o[k] = isFinite(v) && v >= 0 ? v : D[k]; });
    CHK.forEach(function (k) { o[k] = $(k).checked; });
    o.currentAge = Math.min(69, Math.max(20, o.currentAge));
    o.investYears = Math.min(40, Math.max(1, Math.floor(o.investYears)));
    o.autoLeaveYears = Math.min(35, Math.max(1, Math.floor(o.autoLeaveYears)));
    return o;
  }
  function write(o) {
    NUM.forEach(function (k) { $(k).value = o[k]; });
    CHK.forEach(function (k) { $(k).checked = !!o[k]; });
  }
  function save(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} }
  function load() { try { var s = localStorage.getItem(KEY); if (s) return Object.assign({}, D, JSON.parse(s)); } catch (e) {} return Object.assign({}, D); }
  function bars(el, items) {
    var max = Math.max.apply(null, items.map(function (i) { return i.v; }).concat([1]));
    var h = items.length * 38 + 8, s = '<svg viewBox="0 0 360 ' + h + '" role="img" aria-label="比較グラフ">';
    items.forEach(function (it, idx) {
      var y = idx * 38 + 4, w = Math.max(1, Math.round(it.v / max * 200));
      s += '<text x="0" y="' + (y + 10) + '" font-size="10" fill="#345">' + esc(it.l) + '</text>' +
        '<rect x="0" y="' + (y + 14) + '" width="' + w + '" height="14" rx="3" fill="' + it.c + '"/>' +
        '<text x="' + (w + 6) + '" y="' + (y + 25) + '" font-size="10" fill="#123">' + esc(yen(it.v)) + '</text>';
    });
    el.innerHTML = s + '</svg>';
  }
  var last;
  function render() {
    var i = read(); save(i); var r = DcCalc.calc(i); last = { i: i, r: r };
    var status = r.isExpired6Months ? '期限超過（自動移換の恐れ）' : ('あと' + r.monthsLeft + 'ヶ月');
    $('summary').innerHTML =
      '<div class="sc"><b>6ヶ月期限</b><span>' + esc(status) + '</span></div>' +
      '<div class="sc"><b>即iDeCo移換 vs 放置 生涯差額</b><span>' + esc(yen(r.lifetimePenaltyGap)) + '</span></div>' +
      '<div class="sc"><b>受給開始可能年齢（即移換→放置）</b><span>' + r.startAgeA + '歳→' + r.startAgeB + '歳</span></div>' +
      '<div class="sc"><b>iDeCo拠出可能上限（2026年12月〜）</b><span>' + esc(yen(r.idecoMaxLimit)) + '/月</span></div>';
    var w = [];
    if (r.isExpired6Months) w.push('6ヶ月期限超過：自動移換されている可能性があります。手数料と運用停止に注意。');
    if (r.startAgeB > r.startAgeA) w.push('通算加入者等期間が不足し、受取開始が' + r.startAgeA + '歳→' + r.startAgeB + '歳へ遅れる可能性があります。');
    if (r.bankWipeout) w.push('高額な運営管理手数料で最終資産が0円になります（年間手数料 ' + yen(r.bankFeeAnnual) + '）。ネット証券等の0円機関と比較してください。');
    if (r.overLimit) w.push('iDeCo掛金が拠出可能上限（' + yen(r.idecoMaxLimit) + '/月）を超えています。');
    w.push('2027年1月引落分から国基連手数料が月120円に改定予定。年単位拠出でも月数×120円となります。');
    w.push(r.canWithdrawSmall ? '脱退一時金（1.5万円以下）の対象となる可能性があります。' : '脱退一時金（残高1.5万円以下かつ期限内）の要件は満たしていません。');
    w.push(r.canWithdrawSpecial ? '特例の脱退一時金（25万円以下・5年以下等）の要件に該当する可能性。裁定手数料4,180円。' : '特例の脱退一時金の判定: 該当しません（全要件の確認が必要）。');
    $('warnings').innerHTML = w.map(function (t) { return '<div class="warn">' + esc(t) + '</div>'; }).join('');
    var items = [];
    if (i.hasNewCorpDc) items.push({ l: 'ルート1 転職先企業型DCへ移換', v: r.asset1, c: '#2a9d8f' });
    items.push({ l: 'ルート2 期限内にiDeCoへ移換', v: r.asset2, c: '#1d3557' });
    items.push({ l: 'ルート3 自動移換放置後にiDeCo', v: r.asset3, c: '#d64545' });
    bars($('chartAssets'), items);
    bars($('chartFees'), [
      { l: '初回手数料', v: r.autoInitFee, c: '#e9a23b' },
      { l: '管理手数料（4ヶ月目〜 98円/月）', v: r.autoMgmtFeeTotal, c: '#d64545' },
      { l: '再移換手数料', v: r.autoReRolloverFee, c: '#7b5ea7' }]);
  }
  function checklist() {
    var r = last.r;
    return ['【企業型DC 移換アクションチェックリスト】',
      '□ 資格喪失通知書で資格喪失日を確認（翌月から6ヶ月が期限）',
      '□ 移換元の運営管理機関（RK）に残高と手続き方法を確認',
      '□ 転職先に企業型DCがあるか人事に確認（あれば移換が最安）',
      '□ ネット証券等でiDeCo口座開設（運営管理手数料0円の機関を比較）',
      '□ 移換申込書（K-003等）を提出',
      '□ 6ヶ月期限: ' + (r.isExpired6Months ? '超過済み（自動移換の状況を確認）' : 'あと' + r.monthsLeft + 'ヶ月'),
      '※概算です。最終判断は各機関の最新情報で確認してください。'].join('\n');
  }
  function copy() {
    var t = checklist(), done = function () { $('copyMsg').textContent = 'コピーしました'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { fallback(t); done(); });
    else { fallback(t); done(); }
  }
  function fallback(t) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); }
  document.addEventListener('DOMContentLoaded', function () {
    write(load());
    NUM.concat(CHK).forEach(function (k) { $(k).addEventListener('input', render); $(k).addEventListener('change', render); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-preset]'), function (b) {
      b.addEventListener('click', function () { write(Object.assign({}, D, PRESETS[b.getAttribute('data-preset')])); render(); });
    });
    $('resetBtn').addEventListener('click', function () { try { localStorage.removeItem(KEY); } catch (e) {} write(D); $('copyMsg').textContent = ''; render(); });
    $('copyBtn').addEventListener('click', copy);
    render();
  });
})();
