const {calc}=require('../calc.js');const cases=require('./cases.json');let bad=0;
for(const c of cases){const r=calc(c.in);for(const k in c.exp){if(r[k]!==c.exp[k]){bad++;console.log('FAIL',c.id,k,r[k],'!=',c.exp[k]);}}}
console.log(bad?'FAILED':'ALL PASS');process.exit(bad?1:0);
