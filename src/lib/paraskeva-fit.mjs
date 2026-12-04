// A fit assessment, not a predictive model or a trading recommendation.
// Explicit unmet workflow needs matter more than a generic numerical score.
export const fitQuestions = [
  {id:'workload', question:'How do you execute and manage your trades today?', options:[
    ['occasional','Infrequently, or my current tools handle the work.'],
    ['manual','I manually copy or manage trades several times a week.'],
    ['missed','It requires regular attention, and time-sensitive actions can be missed.'],
    ['exploring','I am still looking for signals or a trading strategy.'],
  ]},
  {id:'rules', question:'Do your current tools cover your trade-management rules?', options:[
    ['basic','Yes, or basic entry, stop loss and take profit are all I need.'],
    ['conditional','No. I manually change or cancel orders when specific conditions are met.'],
    ['complex','No. I need coordinated rules across several positions or events that my tools cannot handle.'],
  ]},
  {id:'recovery', question:'If the connection drops during an execution, what happens?', options:[
    ['covered','My current system or simple workflow handles this adequately.'],
    ['manual','I have to check the execution provider manually before continuing.'],
    ['uncertain','I cannot reliably tell what executed, or have experienced missed or duplicated actions.'],
  ]},
  {id:'isolation', question:'How well does your setup handle separate strategies or accounts?', options:[
    ['single','I use one workflow, or my current setup separates accounts adequately.'],
    ['same','I need multiple accounts, but they follow essentially the same rules.'],
    ['different','I need different rules and separate execution state that my current setup cannot manage.'],
  ]},
  {id:'validation', question:'How do you check that a change to your rules works as intended?', options:[
    ['adequate','My existing tests or manual checks are sufficient.'],
    ['manual','I can check individual results, but investigating issues takes time.'],
    ['replay','My current tools lack the historical replay or audit evidence I need.'],
  ]},
];

export function evaluateParaskevaFit(answers) {
  const allowed = [
    ['occasional','manual','missed','exploring'],
    ['basic','conditional','complex'],
    ['covered','manual','uncertain'],
    ['single','same','different'],
    ['adequate','manual','replay'],
  ];
  if (!Array.isArray(answers) || answers.length !== allowed.length || !allowed.every((values,i)=>values.includes(answers[i]))) return null;
  const [workload,rules,recovery,isolation,validation] = answers;
  if (workload === 'exploring') return {
    kind:'not-ready', title:'Define your trading workflow first.',
    copy:'Paraskeva implements specified execution and management rules. It does not provide profitable strategies or trading signals. Establish a repeatable workflow before investing in custom automation.',
    reasons:[], needs:[], demo:false,
  };
  // Diagnostic details are not additional score points: several can arise from one answer.
  const needs = [
    ['routine','Automate repetitive trade actions',workload==='manual'||workload==='missed'],
    ['timing','Handle time-sensitive instructions',workload==='missed'],
    ['conditional','Conditional order and position management',rules!=='basic'],
    ['coordination','Coordinate rules across positions or events',rules==='complex'],
    ['verification','Verify execution outcomes after interruptions',recovery!=='covered'],
    ['recovery','Recover uncertain work without duplicate actions',recovery==='uncertain'],
    ['isolation','Isolate strategies, accounts and execution state',isolation==='different'],
    ['investigation','Investigate decisions with clearer audit evidence',validation!=='adequate'],
    ['replay','Historical replay or richer validation evidence',validation==='replay'],
  ].map(([id,label,identified])=>({id,label,identified}));
  const reasons = [];
  if (rules !== 'basic') reasons.push('Conditional or coordinated trade-management rules.');
  if (recovery !== 'covered') reasons.push('Manual verification or uncertain execution outcomes.');
  if (isolation === 'different') reasons.push('Separate rules, configurations and state across instances.');
  if (validation !== 'adequate') reasons.push('A more repeatable way to validate or investigate decisions.');
  const highWorkload = workload === 'missed';
  const severe = [rules==='complex',recovery==='uncertain',isolation==='different',validation==='replay'].filter(Boolean).length;
  if (!reasons.length) {
    if (workload !== 'occasional' || isolation === 'same') return {
      kind:'simple', title:'A simpler tool is probably enough.',
      copy:'Your workflow appears to need straightforward execution or copying rather than a custom stateful platform. A standard copier or a small automation script may be more cost-effective. Revisit Paraskeva if your rules or recovery needs become more complex.',
      reasons:[], needs, demo:false,
    };
    return {
      kind:'not-needed', title:'You probably do not need Paraskeva.',
      copy:'Your current workflow appears to meet your needs without a meaningful gap that justifies custom automation. Keep the simpler setup unless a specific operational problem emerges.',
      reasons:[], needs, demo:false,
    };
  }
  if (severe >= 2 || (severe >= 1 && (reasons.length >= 2 || highWorkload))) return {
    kind:'strong',title:'Paraskeva is a strong fit for You.',
    copy:'Your answers point to operational needs beyond simple copying. A tailored implementation could be worth evaluating, provided the rules are specified and your providers can be integrated and validated.',
    reasons,needs,demo:true,
  };
  return {
    kind:'potential',title:'Worth exploring, but not necessarily a custom platform.',
    copy:'You have a specific workflow gap that Paraskeva may address. Compare a simpler targeted fix first, then consider a scoped demo if the gap persists. Integration feasibility and delivery effort still need to be checked.',
    reasons,needs,demo:true,
  };
}

// Only reads selected radio values and updates the current page. No network,
// storage, tracking, lead capture, or automatic messages.
export function mountParaskevaFit(root,evaluate) {
  if (!root || root.dataset.fitReady === 'true') return;
  const ui=root.querySelector('[data-fit-ui]');
  const steps=[...root.querySelectorAll('[data-fit-step]')];
  const progress=root.querySelector('[data-fit-progress]');
  const meter=root.querySelector('[data-fit-meter]');
  const back=root.querySelector('[data-fit-back]');
  const next=root.querySelector('[data-fit-next]');
  const controls=root.querySelector('[data-fit-controls]');
  const result=root.querySelector('[data-fit-result]');
  const resultTitle=root.querySelector('[data-fit-title]');
  const resultCopy=root.querySelector('[data-fit-copy]');
  const reasons=root.querySelector('[data-fit-reasons]');
  const diagnostic=root.querySelector('[data-fit-diagnostic]');
  const notIndicated=root.querySelector('[data-fit-not-indicated]');
  const identifiedCount=root.querySelector('[data-fit-identified-count]');
  const notIndicatedCount=root.querySelector('[data-fit-not-indicated-count]');
  const identifiedEmpty=root.querySelector('[data-fit-identified-empty]');
  const notIndicatedEmpty=root.querySelector('[data-fit-not-indicated-empty]');
  const badge=root.querySelector('[data-fit-badge]');
  const demo=root.querySelector('[data-fit-demo]');
  const restart=root.querySelector('[data-fit-restart]');
  if (!ui||!steps.length||!progress||!meter||!back||!next||!controls||!result||!resultTitle||!resultCopy||!reasons||!diagnostic||!notIndicated||!identifiedCount||!notIndicatedCount||!identifiedEmpty||!notIndicatedEmpty||!badge||!demo||!restart) return;
  let index=0;
  const getAnswer=step=>step.querySelector('input[type="radio"]:checked')?.value;
  const syncNext=()=>{next.disabled=!getAnswer(steps[index]);};
  function showStep(focus=false){
    steps.forEach((step,i)=>{step.hidden=i!==index;});
    result.hidden=true;
    controls.hidden=false;
    progress.textContent='Question '+(index+1)+' of '+steps.length;
    meter.max=steps.length;meter.value=index+1;
    back.disabled=index===0;
    next.textContent=index===steps.length-1?'See my result':'Next question';
    syncNext();
    if(focus)steps[index].querySelector('legend')?.focus({preventScroll:true});
  }
  function showResult(){
    const assessment=evaluate(steps.map(getAnswer));
    if(!assessment)return;
    steps.forEach(step=>{step.hidden=true;});
    controls.hidden=true;
    progress.textContent='Assessment complete';
    meter.value=steps.length;
    resultTitle.textContent=assessment.title;
    resultCopy.textContent=assessment.copy;
    const doc=root.ownerDocument;
    const labels={'not-ready':'Not ready yet','not-needed':'No substantial need',simple:'Simple automation',potential:'Potential fit',strong:'Strong fit'};
    badge.textContent=labels[assessment.kind];
    badge.dataset.fitTone=assessment.kind;
    reasons.replaceChildren();
    notIndicated.replaceChildren();
    let yes=0,no=0;
    for(const need of assessment.needs){
      const item=doc.createElement('li');
      item.className=need.identified?'ps-fit-need is-identified':'ps-fit-need is-not-indicated';
      item.dataset.fitNeed=need.id;
      item.dataset.fitIdentified=String(need.identified);
      const mark=doc.createElement('span');
      mark.className='ps-fit-need-mark';
      mark.setAttribute('aria-hidden','true');
      mark.textContent=need.identified?'✓':'×';
      const text=doc.createElement('span');
      text.textContent=need.label;
      item.append(mark,text);
      if(need.identified){reasons.append(item);yes++;}
      else {notIndicated.append(item);no++;}
    }
    identifiedCount.textContent=String(yes);
    notIndicatedCount.textContent=String(no);
    diagnostic.hidden=assessment.needs.length===0;
    reasons.hidden=yes===0;
    notIndicated.hidden=no===0;
    identifiedEmpty.hidden=yes!==0;
    notIndicatedEmpty.hidden=no!==0;
    demo.hidden=!assessment.demo;
    result.dataset.fitKind=assessment.kind;
    result.hidden=false;
    resultTitle.focus({preventScroll:true});
  }
  root.addEventListener('change',event=>{
    if(event.target.matches('input[type="radio"]'))syncNext();
  });
  next.addEventListener('click',()=>{
    if(!getAnswer(steps[index]))return;
    if(index===steps.length-1)showResult();
    else {index++;showStep(true);}
  });
  back.addEventListener('click',()=>{if(index>0){index--;showStep(true);}});
  restart.addEventListener('click',()=>{
    for(const input of root.querySelectorAll('input[type="radio"]'))input.checked=false;
    delete result.dataset.fitKind;
    index=0;showStep(true);
  });
  root.dataset.fitReady='true';
  ui.hidden=false;
  showStep();
}
