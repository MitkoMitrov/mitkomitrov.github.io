import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from 'jsdom';
import {fitQuestions,evaluateParaskevaFit} from '../src/lib/paraskeva-fit.mjs';

const cases=[
  [['occasional','basic','covered','single','adequate'],'not-needed',false],
  [['missed','basic','covered','same','adequate'],'simple',false],
  [['exploring','complex','uncertain','different','replay'],'not-ready',false],
  [['manual','conditional','covered','single','adequate'],'potential',true],
  [['occasional','basic','manual','single','adequate'],'potential',true],
  [['occasional','basic','covered','different','adequate'],'potential',true],
  [['occasional','basic','covered','single','replay'],'potential',true],
  [['missed','complex','covered','single','adequate'],'strong',true],
  [['manual','complex','uncertain','different','replay'],'strong',true],
];
test('suitability outcomes distinguish real unmet needs from simple copying and undefined strategies',()=>{
  assert.equal(fitQuestions.length,5);
  for(const [answers,kind,demo] of cases){
    const r=evaluateParaskevaFit(answers);
    assert.equal(r.kind,kind,answers.join(','));
    assert.equal(r.demo,demo);
    assert.equal(r.needs.length,kind==='not-ready'?0:9);
    assert.ok(r.title&&r.copy);
  }
  for(const invalid of [undefined,[],['manual','basic','covered','single','bad'],Array(6).fill('manual')])assert.equal(evaluateParaskevaFit(invalid),null);
});
test('every valid combination gives a bounded outcome and never pitches a demo to an undefined strategy or a simple workflow',()=>{
  const combinations=fitQuestions.reduce((previous,q)=>previous.flatMap(a=>q.options.map(([value])=>[...a,value])),[[]]);
  for(const answers of combinations){
    const r=evaluateParaskevaFit(answers);
    assert.ok(['not-needed','simple','not-ready','potential','strong'].includes(r.kind));
    if(answers[0]==='exploring')assert.equal(r.demo,false);
    if(answers[1]==='basic'&&answers[2]==='covered'&&answers[3]!=='different'&&answers[4]==='adequate')assert.equal(r.demo,false);
    assert.equal(r.demo,['potential','strong'].includes(r.kind));
    assert.equal(r.needs.length,r.kind==='not-ready'?0:9);
    assert.equal(new Set(r.needs.map(n=>n.id)).size,r.needs.length);
    assert.ok(r.needs.every(n=>typeof n.identified==='boolean'));
    if(r.kind!=='not-ready'){
      const yes=r.needs.filter(n=>n.identified).map(n=>n.id);
      assert.equal(yes.includes('routine'),['manual','missed'].includes(answers[0]));
      assert.equal(yes.includes('timing'),answers[0]==='missed');
      assert.equal(yes.includes('conditional'),answers[1]!=='basic');
      assert.equal(yes.includes('coordination'),answers[1]==='complex');
      assert.equal(yes.includes('verification'),answers[2]!=='covered');
      assert.equal(yes.includes('recovery'),answers[2]==='uncertain');
      assert.equal(yes.includes('isolation'),answers[3]==='different');
      assert.equal(yes.includes('investigation'),answers[4]!=='adequate');
      assert.equal(yes.includes('replay'),answers[4]==='replay');
    }
  }
});
test('built assessment supports all five steps, required answers, back, restart and honest result branches',async()=>{
  const html=await readFile('dist/paraskeva/index.html','utf8');
  const dom=new JSDOM(html,{url:'https://mitko.mk/paraskeva/',runScripts:'outside-only'});
  const doc=dom.window.document,root=doc.querySelector('[data-ps-fit]');
  assert.ok(root);
  const script=root.querySelector('script');
  assert.ok(script);
  dom.window.eval(script.textContent);
  const steps=[...root.querySelectorAll('[data-fit-step]')];
  const next=root.querySelector('[data-fit-next]'),back=root.querySelector('[data-fit-back]');
  const result=root.querySelector('[data-fit-result]'),demo=root.querySelector('[data-fit-demo]');
  const restart=root.querySelector('[data-fit-restart]');
  const pick=(i,value)=>steps[i].querySelector(`input[value="${value}"]`).click();
  const run=answers=>{answers.forEach((value,i)=>{pick(i,value);assert.equal(next.disabled,false);next.click();});};
  assert.equal(root.querySelector('[data-fit-ui]').hidden,false);
  assert.equal(steps.filter(s=>!s.hidden).length,1);
  assert.ok(next.disabled&&back.disabled);
  next.click();assert.equal(root.querySelector('[data-fit-progress]').textContent,'Question 1 of 5');
  pick(0,'manual');next.click();
  assert.equal(root.querySelector('[data-fit-progress]').textContent,'Question 2 of 5');
  assert.ok(next.disabled);
  back.click();assert.equal(steps[0].querySelector(':checked').value,'manual');
  run(['manual','basic','covered','same','adequate']);
  assert.equal(result.hidden,false);assert.equal(result.dataset.fitKind,'simple');assert.equal(demo.hidden,true);
  assert.equal(result.querySelectorAll('[data-fit-reasons] [data-fit-identified="true"]').length,1);
  assert.equal(result.querySelectorAll('[data-fit-not-indicated] [data-fit-identified="false"]').length,8);
  assert.equal(result.querySelector('[data-fit-identified-count]').textContent,'1');
  assert.equal(result.querySelector('[data-fit-not-indicated-count]').textContent,'8');
  assert.equal(result.querySelector('[data-fit-reasons] .ps-fit-need-mark').textContent,'✓');
  assert.equal(result.querySelector('[data-fit-not-indicated] .ps-fit-need-mark').textContent,'×');
  restart.click();assert.equal(result.hidden,true);assert.equal(root.querySelectorAll('input:checked').length,0);assert.equal(next.disabled,true);
  run(['missed','complex','uncertain','different','replay']);
  assert.equal(result.dataset.fitKind,'strong');assert.equal(demo.hidden,false);
  assert.equal(result.querySelector('[data-fit-reasons]').children.length,9);
  assert.equal(result.querySelector('[data-fit-identified-count]').textContent,'9');
  assert.ok(result.querySelector('[data-fit-not-indicated]').hidden);
  restart.click();run(['exploring','complex','uncertain','different','replay']);
  assert.equal(result.dataset.fitKind,'not-ready');assert.ok(result.querySelector('[data-fit-diagnostic]').hidden);
  dom.window.close();
});
