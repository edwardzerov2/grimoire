const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8');
const code=html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert(html.includes('grid-template-rows:minmax(0,1fr) auto'));
assert(html.includes('grid-template-columns:repeat(5,minmax(0,1fr))'));
const elems=new Map(),handlers={},store={};
const get=s=>{if(!elems.has(s))elems.set(s,{innerHTML:'',textContent:'',dataset:{},classList:{add(){},remove(){}},style:{getPropertyValue(){return ''},setProperty(){}},closest(){return this},addEventListener(n,f){handlers[s+':'+n]=f},showModal(){},close(){}});return elems.get(s)};
let allowRestore=true;
const context={document:{querySelector:get,documentElement:get('html'),addEventListener(n,f){handlers[n]=f}},window:{scrollTo(){}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},console,Date,Math,JSON,setTimeout:()=>0,clearTimeout(){},globalThis:{},confirm:()=>allowRestore};
vm.createContext(context);vm.runInContext(code,context);
assert(get('#view').innerHTML.includes('Low Rank'));
const click=dataset=>handlers.click({target:{closest:()=>({dataset})}});
let date=new Date();const iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
if(date.getDay()===0)date.setDate(date.getDate()-2);if(date.getDay()===6)date.setDate(date.getDate()-1);
click({date:iso(date)});click({toggle:'wake'});
assert(get('#view').innerHTML.includes('mission done'));
const stored=JSON.parse(store['grimoire-prototype-v1']);assert.equal(stored.logs[iso(date)].wake.attribute,'ORG');
click({tab:'history'});assert(get('#view').innerHTML.includes('Planejar o dia'));
click({tab:'mastery'});let mastery=get('#view').innerHTML;assert(mastery.includes('radar-chart'));assert(mastery.includes('Organização: 5 XP'));assert(mastery.includes('GRT'));assert(mastery.includes('ERU'));assert(!mastery.includes('Primeira transmutação'));
click({tab:'achievements'});assert(get('#view').innerHTML.includes('Primeira transmutação'));assert(get('#view').innerHTML.includes('Próximo: Bronze'));
click({tab:'missions'});click({filter:'Treino'});assert(get('#view').innerHTML.includes('Treinamento'));assert(!get('#view').innerHTML.includes('Planejar o dia'));
click({action:'theme'});assert.equal(get('html').dataset.theme,'light');
assert(get('#mobileNav').innerHTML.includes('Conquistas'));
const legacy=JSON.parse(store['grimoire-prototype-v1']);
delete legacy.logs[iso(date)].wake.attribute;
store['grimoire-prototype-v1']=JSON.stringify(legacy);
vm.runInContext(code,context);
click({tab:'mastery'});assert(get('#view').innerHTML.includes('Organização: 5 XP'));
console.log('PASS: 5 tabs, radar attributes, attribute snapshot, history, achievements, filters, theme');

async function testBackupRestore(){
  const original=store['grimoire-prototype-v1'];
  const selectBackup=async (text,size=text.length)=>{
    const input={value:'backup.json',files:[{size,text:async()=>text}]};
    await handlers['#backupInput:change']({currentTarget:input});
    assert.equal(input.value,'');
  };
  for(const text of ['{oops',JSON.stringify({missions:[],logs:{'2027-02-30':{}},theme:'light'}),JSON.stringify({...legacy,missions:[...legacy.missions,legacy.missions[0]]})]){
    await selectBackup(text);
    assert.equal(store['grimoire-prototype-v1'],original);
  }
  await selectBackup(JSON.stringify(legacy),1024*1024+1);
  assert.equal(store['grimoire-prototype-v1'],original);
  const replacement={...legacy,theme:'light',missions:legacy.missions.map(m=>({...m,name:'Backup '+m.name}))};
  allowRestore=false;
  await selectBackup(JSON.stringify(replacement));
  assert.equal(store['grimoire-prototype-v1'],original);
  allowRestore=true;
  const write=context.localStorage.setItem;
  context.localStorage.setItem=()=>{throw new Error('Quota exceeded')};
  await selectBackup(JSON.stringify(replacement));
  assert.equal(store['grimoire-prototype-v1'],original);
  context.localStorage.setItem=write;
  await selectBackup(JSON.stringify(replacement));
  assert.deepStrictEqual(JSON.parse(store['grimoire-prototype-v1']),replacement);
  click({tab:'history'});
  assert(get('#view').innerHTML.includes('Planejar o dia'));
  assert(get('#view').innerHTML.includes('data-action="import"'));
  assert.equal(get('html').dataset.theme,'light');
  console.log('PASS: backup validation, cancel, storage failure, and restore');
}
testBackupRestore().catch(error=>{console.error(error);process.exitCode=1});
