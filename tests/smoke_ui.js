const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:800}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+path.resolve(__dirname,'../index.html'));
const ok=[];const chk=(n,c)=>{ok.push([n,c]);};
chk('no hscroll',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
chk('summary',(await p.textContent('#summary')).includes('6ヶ月期限'));
await p.click('[data-preset=newdc]');chk('preset newdc',(await p.inputValue('#idecoMonthlyContrib'))==='37000'&&await p.isChecked('#hasNewCorpDc'));
await p.fill('#dcBalance','2000000');await p.reload();chk('persist',(await p.inputValue('#dcBalance'))==='2000000');
await p.context().grantPermissions(['clipboard-read','clipboard-write']).catch(()=>{});
await p.click('#copyBtn');chk('copy msg',(await p.textContent('#copyMsg')).includes('コピー'));
await p.click('#resetBtn');chk('reset',(await p.inputValue('#dcBalance'))==='1500000');
chk('no hscroll after',await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth));
chk('console errors 0',errs.length===0);
let bad=0;for(const [n,c] of ok){console.log(c?'PASS':'FAIL',n);if(!c)bad++}
await b.close();process.exit(bad?1:0)})();
