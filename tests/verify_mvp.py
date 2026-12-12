import subprocess, sys, os, re, json
from decimal import Decimal, ROUND_HALF_UP, getcontext
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fails = 0; n = 0
def check(name, cond):
    global fails, n
    n += 1
    if not cond: fails += 1; print('FAIL', name)
getcontext().prec = 50
def rhu(x): return int(Decimal(x).quantize(Decimal(1), rounding=ROUND_HALF_UP))
def py(i):
    d = dict(dcBalance=1500000, currentAge=32, pastDcMonths=72, monthsSinceLoss=1, autoLeaveYears=5, newCorpDcEmployerContrib=0, idecoMonthlyContrib=20000, idecoAdminFeeMonthly=0, investYears=28, expectedReturnPct=4.0, marginalTaxRatePct=20.21); d.update(i)
    N = d['investYears']*12; L = min(N, d['autoLeaveYears']*12)
    rm = Decimal(str(d['expectedReturnPct']))/100/12
    fv = lambda m: (1+rm)**m
    an = lambda m: Decimal(m) if rm == 0 else ((1+rm)**m-1)/rm
    mf = (186 if d['idecoMonthlyContrib'] > 0 else 66) + d['idecoAdminFeeMonthly']
    init2 = 2829 if (d['dcBalance'] > 0 or d['idecoMonthlyContrib'] > 0) else 0
    a2 = rhu(max(Decimal(0), Decimal(max(0, d['dcBalance']-init2))*fv(N) + (d['idecoMonthlyContrib']-mf)*an(N)))
    ad = min(d['dcBalance'], (4348 if d['dcBalance'] > 0 else 0) + max(0, L-3)*98 + (550 if d['dcBalance'] > 0 else 0))
    bal = max(0, d['dcBalance']-ad); nr = max(0, N-L)
    ats = rhu(Decimal(d['idecoMonthlyContrib'])*12*Decimal(str(d['marginalTaxRatePct']))/100)
    if nr > 0:
        a3 = rhu(max(Decimal(0), Decimal(max(0, bal-2829))*fv(nr) + (d['idecoMonthlyContrib']-mf)*an(nr))); t3 = ats*(nr//12)
    else: a3 = bal; t3 = 0
    return dict(asset2=a2, fee2=init2+mf*N, taxSaving2=ats*d['investYears'], autoDirectFeeTotal=ad, asset3=a3, lifetimePenaltyGap=(a2+ats*d['investYears'])-(a3+t3))
cases = json.load(open(os.path.join(root, 'tests/cases.json')))
for c in cases:
    p = py(c['in'])
    for k, v in c['exp'].items():
        if k in p: check(c['id']+' py '+k, p[k] == v)
r = subprocess.run(['node', os.path.join(root, 'tests/run_cases.js')], capture_output=True, text=True)
check('JS run_cases exit 0', r.returncode == 0)
src = {f: open(os.path.join(root, f), encoding='utf-8').read() for f in ['index.html', 'style.css', 'app.js', 'calc.js']}
alls = '\n'.join(src.values())
check('no twitter/x.com', not re.search(r'twitter\.com|x\.com|hatena', alls, re.I))
check('no a8 direct', 'a8.net' not in alls.lower())
check('no old henachokoo url', not re.search(r'henachokoo(?!09-22)', alls))
check('no external script', not re.search(r'<script[^>]+src=["\']https?:', alls))
check('no fetch/XHR', not re.search(r'fetch\(|XMLHttpRequest', alls))
check('amazon tag', 'tag=henachokoo09-22' in src['index.html'])
check('note link', 'https://note.com/wotaby' in src['index.html'])
check('badge', '参考目安（2026年12月時点）' in src['index.html'])
check('viewport', 'name="viewport"' in src['index.html'])
check('storage key', 'corporate_dc_rollover_checker_v1' in src['app.js'])
check('roundHalfUp', 'Math.sign(n) * Math.round(Math.abs(n))' in src['calc.js'])
print('%d checks, %d failures' % (n, fails)); sys.exit(1 if fails else 0)
