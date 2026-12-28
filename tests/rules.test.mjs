import test from 'node:test';
import assert from 'node:assert/strict';

// Reference model of Notion formulas; tests rule intent, not Notion runtime.
function rewards({ status, target, actual, overdrive, exp = 25, sp = 10, attribute = 15 }) {
  const complete = status === 'Done' && target > 0 && actual >= target;
  const bonus = complete && overdrive ? Math.min(0.2, Math.max(0, (actual - target) / target)) : 0;
  const stableRound = v => Math.round(Math.round(v * 1e6) / 1e6);
  return {
    exp: complete ? stableRound(exp * (1 + 1.5 * bonus)) : 0,
    sp: complete ? stableRound(sp * (1 + 2.5 * bonus)) : 0,
    attribute: complete ? attribute : 0
  };
}
const quest = {status:'Done',target:50,actual:50,overdrive:true};
test('completion, caps, and eligibility', () => {
  assert.deepEqual(rewards(quest), {exp:25,sp:10,attribute:15});
  assert.deepEqual(rewards({...quest,actual:55}), {exp:29,sp:13,attribute:15});
  assert.deepEqual(rewards({...quest,actual:60}), {exp:33,sp:15,attribute:15});
  assert.deepEqual(rewards({...quest,actual:75}), {exp:33,sp:15,attribute:15});
  assert.deepEqual(rewards({...quest,actual:60,overdrive:false}), {exp:25,sp:10,attribute:15});
  for (const change of [{status:'Planned'}, {status:'Excused'}, {status:'Skipped'}, {actual:49}, {target:0}]) {
    assert.deepEqual(rewards({...quest,...change}), {exp:0,sp:0,attribute:0});
  }
});
test('level progression is nondecreasing', () => {
  const level = xp => Math.floor(Math.sqrt(Math.max(0,xp)/100))+1;
  assert.equal(level(0),1);
  assert.equal(level(100),2);
  assert.equal(level(400),3);
  assert.equal(level(244000),50);
});
test('ledger has a single signed purchase debit; item state is independent', () => {
  const balance = (earned, ledger) => earned + ledger.reduce((sum,item)=>sum+item.amount,0);
  const purchase = {amount:-150,state:'Available'};
  assert.equal(balance(480,[purchase]),330);
  assert.equal(balance(480,[{...purchase,state:'Redeemed'}]),330);
  assert.equal(balance(480,[{...purchase,state:'Revoked'}]),330);
});
test('mastery uses configurable positive thresholds', () => {
  const mastery = (progress,thresholds) => Math.max(0,...thresholds.map((goal,i)=>goal>0&&progress>=goal?i+1:0));
  assert.equal(mastery(0,[10,100,500,1000,2500,5000]),0);
  assert.equal(mastery(750,[10,100,500,1000,2500,5000]),3);
  assert.equal(mastery(1,[1,0,0,0,0,0]),1);
  assert.equal(Math.max(0,3-2)*40,40);
  assert.equal(Math.max(0,3-3)*40,0);
});
