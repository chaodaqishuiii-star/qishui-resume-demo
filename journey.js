import {cases} from './cases.js?v=9';
const $ = selector => document.querySelector(selector);
const safe = text => String(text).replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Keep quantities and short search terms together without changing copy or PDF text.
const typeset = text => safe(text).replace(/\d[\d,]*(?:\.\d+)?(?:%| (?:万(?:条|人)?|个百分点|个月|小时|ms|QPS|条|天|个|组|次|人|篇|轮|笔|家|名|位|周|分钟))|“[^”]{1,8}”|实习|正职|投递|补入|复查表|别称|A\/B 实验/g,part=>'<span class="phrase">'+part+'</span>');
const paths = {
  arrow:'M4 12h16m-6-6 6 6-6 6', back:'M20 12H4m6-6-6 6 6 6', down:'m6 9 6 6 6-6',
  check:'m4 12 5 5L20 6', plus:'M5 12h14M12 5v14', close:'m6 6 12 12M18 6 6 18',
  share:'M12 15V3m-5 5 5-5 5 5M5 11H4v8q0 2 2 2h12q2 0 2-2v-8h-1',
  expand:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  file:'M6 3h8l5 5v12q0 1-1 1H6q-1 0-1-1V4q0-1 1-1Zm7 0v6h6M9 13h6M9 17h4',
  search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0Zm-2 4.7 5 5',
  layers:'m2 8 10-5 10 5-10 5ZM3 12.5l9 4.5 9-4.5M3 17l9 4.5 9-4.5',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
  school:'m2 9 10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v7',
  work:'M4 7h16q1 0 1 2v10q0 1-1 1H4q-1 0-1-1V9q0-2 1-2Zm5 0V4h6v3M3 12q9 4 18 0m-9 1v2',
  edit:'m4 16 12-12q1-1 2 0l2 2q1 1 0 2L8 20l-5 1ZM14 6l4 4',
  copy:'M9 8h10q2 0 2 2v9q0 2-2 2H9q-1 0-1-2v-9q0-2 1-2ZM15 5q0-2-2-2H5q-2 0-2 2v9q0 2 2 2',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v3q0 2 2 2h12q2 0 2-2v-3',
  redo:'M3 10a9 9 0 1 1 2 8M3 4v6h6',
  star:'M10 3Q9 12 2 12q7 1 8 9 1-8 8-9-7 0-8-9Zm9-1v6m-3-3h6',
  link:'m10 13 4-4M9 8l3-3a5 5 0 0 1 7 7l-3 3m-1 1-3 3a5 5 0 0 1-7-7l3-3',
};
const icon = (name,size=18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
const gem = '<img class="gem" src="assets/diamond-peach.svg" width="23" height="23" alt="">';
const steps = ['岗位对照','修改建议','深度优化','定稿导出'];

// Index by experience throughout, including optional follow-up answers.
const clean = () => ({
  selected:sample.topics.map(()=>true), extra:sample.topics.map(()=>false),
  edits:{}, pending:{}, versions:[], open:{1:[],2:[]}, visited:[]
});
const sessions = new Map();
let sample,state,started,step,returnStep,headings;
let focus=-1,original=false,timer,shown=0;
const key = () => [...state.selected,...state.extra].map(Number).join('');
const manual = () => state.edits[key()];
const phone=matchMedia('(max-width:900px)');
function positionPaper(){
  const paper=$('#paper');
  if(phone.matches && $('#inline-paper'))$('#inline-paper').append(paper);
  else $('#workbench').prepend(paper);
}
phone.addEventListener('change',positionPaper);
const modal = $('#modal');
const entryNote = $('#entry-note').textContent;
function caseLink() {
  const url=new URL('./',location.href);
  if(sample.id!==cases[0].id)url.searchParams.set('case',sample.id);
  return url.href;
}
function selectRole(id) {
  const next=cases.find(item=>item.id===id) || cases[0];
  if(next===sample)return;
  if(sample)sessions.set(sample.id,{state,started,step,returnStep,shown});
  sample=next;
  ({state=clean(),started=false,step=0,returnStep=2,shown=0}=sessions.get(next.id)||{});
  headings=[sample.availability?'实习经历':'工作经历','补充信息','教育背景','专业技能'];
}
// Only the fictional resume and opted-in answers can supply text to the PDF.
function compose(stage,selection=state) {
  const intro=sample.availability?.display || '';
  const rows=sample.topics.map((topic,i)=>{
    const base=stage>0 && selection.selected[i]?topic.rewrite:topic.raw;
    const addition=stage>=2 && selection.extra[i]?topic.result:'';
    // A selected answer can tighten the free rewrite. Keep the raw line intact if the rewrite was declined.
    return [i,addition && selection.selected[i] && topic.refined ? topic.refined : base+addition];
  });
  const project=sample.project;
  return {intro,parts:[
    {title:headings[0],line:sample.experience,date:sample.period,rows},
    ...(project ? [{title:'项目经历',line:project.name,date:project.period,rows:project.lines.map(line=>[-1,line])}] : []),
    {title:headings[1],rows:[[-1,sample.more]]},
    {title:headings[2],line:sample.education,date:sample.graduation,rows:[]},
    {title:headings[3],rows:[[-1,sample.skills]]}
  ]};
}
function lines(stage) {
  const {intro,parts} = compose(stage);
  return [sample.name,sample.bio,intro,...parts.flatMap(p => [p.title,p.line && p.line+'｜'+p.date,...p.rows.map(r=>r[1])])].filter(Boolean).join('\n');
}
function output() { return manual() ?? lines(3); }
function passage(i,stage,selection=state) {
  const doc = compose(stage,selection);
  return doc.parts.flatMap(p=>p.rows.filter(r=>r[0]===i).map(r=>r[1])).join('\n');
}
function highlight(i,str,stage) {
  if(i<0 || stage===3) return typeset(str);
  const marked = !$('#workbench').hidden && (step===0 || passage(i,stage)!==passage(i,0));
  if(!marked)return typeset(str);
  return `<mark class="t${i} ${focus===i?'lit':''}">${typeset(str)}</mark>`;
}
function sheet(stage) {
  if(stage===3 && manual()!==undefined) {
    const rows=manual().split('\n');
    return '<article>'+rows.map((s,i)=>{
      if(!i) return '<div class="name">'+safe(s)+'</div>';
      if(headings.includes(s)||s==='项目经历')return '<h3 class="manual-heading">'+s+'</h3>';
      return s?'<p>'+safe(s)+'</p>':'<br>';
    }).join('')+'</article>';
  }
  const {intro,parts} = compose(stage);
  return `<article><div class="name">${sample.name}</div>
    <div class="bio">${sample.bio}${intro?`<span>${typeset(intro)}</span>`:''}</div>
    ${parts.map(p=>`<section><h3>${p.title}</h3>
      ${p.line?`<div class="organization"><strong>${p.line}</strong><time>${p.date}</time></div>`:''}
      ${p.rows.map(([i,text])=>`<p>${highlight(i,text,stage)}</p>`).join('')}</section>`).join('')}</article>`;
}
function toolbar() {
  return `<div class="tool"><span>${icon('file')}${step?'简历预览':'原始简历'}${!step?'<small>虚构示例</small>':''}</span>
    ${step?`<div class="tabs"><button data-action="orig" aria-pressed="${original}">原稿</button><button data-action="now" aria-pressed="${!original}">${step===3?'定稿':'修改后'}</button></div>`:''}
    <button class="square" data-action="expand" aria-label="放大查看简历">${icon('expand')}</button></div>`;
}
function preview() {
  $('#paper').innerHTML = toolbar()+sheet(original?0:step);
}
function heading(title,subtitle) {
  return `<div class="heading"><h1>${title}</h1><p>${subtitle}</p></div>`;
}
function actions(label,symbol='arrow',action='next') {
  return `<div class="actions">${step?`<button class="square prev" data-go="${step===3?returnStep:step-1}" aria-label="上一步">${icon('back',21)}</button>`:''}
    <button class="primary" data-action="${action}">${label}${icon(symbol,20)}</button></div>`;
}
function target() {
  return `<div class="banner"><img src="assets/kitten.jpg" alt=""><i></i><i></i><i></i>
    <div><span>${icon(sample.availability?'school':'work',17)}${sample.name} · ${sample.availability?"找实习":"找正职"}</span><h1>${sample.role}</h1></div></div>
    <div class="inside"><div class="row"><h2>岗位看重什么</h2><button class="text" data-action="jd">完整 JD ${icon('file',16)}</button></div>
    <div class="matches">${sample.topics.map(({title,duty},i)=>`
      <button class="match t${i}" aria-expanded="${focus===i}" data-match="${i}">
        <span class="tile">${icon(['search','layers','work'][i],20)}</span>
        <span><strong>${title}</strong><span class="desc">${duty}</span></span>${icon('down',16)}
        ${focus===i?`<span class="quote">简历原文<br>${typeset(passage(i,0))}</span>`:''}
      </button>`).join('')}</div>
    ${actions('查看修改建议')}
    <div class="hint">虚构示例 · 预设改写 · 无需登录</div></div>`;
}

function choice(i,title,desc,deep=false) {
  const yes=(deep?state.extra:state.selected)[i];
  const before=passage(i,deep?1:0);
  const after=revised(i,deep);
  const verb=deep?'补充':'采用';
  return `<section class="choice t${i}">
    <h3>${i+1}. ${typeset(title)}</h3>
    <p class="desc">${deep?`<b>${sample.name}的回答${i===shown?' · 首页示例':''}</b>`:''}${typeset(desc)}</p>
    <details ${state.open[step][i]?'open':''}>
      <summary>${deep?'对比补充前后':'对比改写前后'}${icon('down',15)}</summary>
      <p>${typeset(before)}</p><p>${typeset(after)}</p>
    </details>
    <button data-toggle="${i}" aria-label="${verb}第 ${i+1} 条${deep?'回答':'建议'}" aria-pressed="${yes}">
      ${icon(yes?'check':'plus',16)}${yes?'已'+verb:verb+(deep?'回答':'建议')}
    </button></section>`;
}
function revised(id,deep) {
  const selection = {selected:state.selected.slice(),extra:state.extra.slice()};
  if(deep) selection.extra[id] = true;
  else selection.selected[id] = true;
  return passage(id,deep?2:1,selection);
}
function advice() {
  const count=state.selected.filter(Boolean).length;
  const extra=state.extra.filter(Boolean).length;
  return `<div class="inside">${heading('免费修改建议','默认采用全部建议，点「已采用」可恢复原文。')}
    <div class="row"><strong role="status">已采用 ${count} / ${state.selected.length}</strong><button data-action="all" class="text">${count===state.selected.length?'取消全选':'全部采用'}</button></div>
    ${sample.topics.map((p,i)=>choice(i,p.change,p.why)).join('')}
    <button class="premium" data-go="2" data-action="next"><span>${gem}<b>深度优化</b></span><strong>${sample.deep}</strong>
      ${sample.topics[shown].answer?`<small>首页示例用到了第 ${shown+1} 条回答</small>`:''}<em>${extra?'已补充 '+extra+' 条':'试试追问'} ${icon('arrow',17)}</em></button>
    <div class="actions"><button class="square prev" data-go="0" aria-label="上一步">${icon('back',21)}</button><button class="skip" data-go="3">${extra?'带上补充内容去定稿':count?'用所选建议定稿':'保留原稿去定稿'}</button></div></div>`;
}
function deep() {
  const count=state.extra.filter(Boolean).length;
  const questions=sample.topics.flatMap((t,i)=>t.answer?[choice(i,t.question,t.answer,true)]:[]);
  return `<div class="inside">${heading(`<span class="rose">${gem}深度优化</span>`,'选择想写进简历的回答，随时可以取消。')}
    <div class="row"><strong role="status">已补充 ${count} / ${questions.length}</strong><small>虚构回答</small></div>
    ${questions.join('')}
    ${actions(count?'查看定稿':'跳过追问，直接定稿')}</div>`;
}
// A manual draft belongs to the exact choices it was edited against.
function rememberVersion() {
  state.versions=state.versions.filter(id=>id!==key());
  if(manual()!==undefined || state.pending[key()]!==undefined)state.versions.unshift(key());
}
function versions() {
  const alternatives=state.versions.filter(id=>id!==key());
  if(!alternatives.length)return '';
  const link=id=>{
    const saved=state.edits[id]!==undefined;
    const labels=bits=>Array.from(bits,(v,i)=>v==='1'?i+1:null).filter(Boolean).join('、')||'无';
    return `<button data-action="restore" data-version="${id}"><span>${saved?'恢复手改版':'找回草稿'}</span><small>建议 ${labels(id.slice(0,state.selected.length))} · 回答 ${labels(id.slice(state.selected.length))}</small></button>`;
  };
  return `<div class="versions"><p>${manual()!==undefined?'当前显示这组选择的手改版。':'当前定稿未合入其他选择下的手动修改。'}</p>
    ${link(alternatives[0])}
    ${alternatives.length>1?`<details><summary>其他版本（${alternatives.length-1}）${icon('down',15)}</summary>${alternatives.slice(1).map(link).join('')}</details>`:''}
  </div>`;
}
function done() {
  const edited=manual()!==undefined;
  const count=state.selected.filter(Boolean).length;
  const extra=state.extra.filter(Boolean).length;
  const notes=[...sample.topics.map((p,i)=>state.selected[i]&&p.change),...sample.topics.map((p,i)=>state.extra[i]&&p.summary),edited&&'已手动编辑'].filter(Boolean);
  return `<div class="inside">
     ${heading('确认定稿',sample.name+' · '+sample.role)}
     ${notes.length?`<details class="summary"><summary>采用 ${count} 条建议 · 补充 ${extra} 条回答${edited?' · 已编辑':''}${icon('down',16)}</summary>
     ${notes.map(t=>`<p>${icon('check',16)}${t}</p>`).join('')}</details>`:'<p class="unchanged">已保留原稿</p>'}
     ${versions()}
     <div id="inline-paper"></div>
     <p id="draft-note" ${state.pending[key()]===undefined?'hidden':''}>有未保存的修改。复制和下载只包含已确认的内容。</p>
     <div class="pair"><button data-action="edit">${icon('edit')}${state.pending[key()]!==undefined?'继续编辑':'编辑定稿'}</button><button data-action="copy">${icon('copy')}复制全文</button></div>
     ${actions('下载 PDF','download','pdf')}
     <p class="hint">复制和下载均使用定稿 · 刷新后清空修改</p>
     <div class="finish-links"><button data-action="switch">${icon('layers',16)}换个岗位</button><button data-action="share">${icon('share',16)}分享示例</button><button data-action="reset">${icon('redo',16)}重新体验</button></div>
     </div>`;
}

// The home preview reads the same passages as the workspace without changing its choices.

function showCase(index) {
  shown=index;
  const topic=sample.topics[index];
  const choice=clean();
  if(topic.answer)choice.extra[index]=true;
  const before=passage(index,0);
  const after=passage(index,2,choice);
  $('#changes').innerHTML=`<div class="requirement"><b>JD</b><span>${topic.duty}</span></div>
    <div class="snippet before"><b>原稿<button data-action="raw">查看完整原稿</button></b><p>${typeset(before)}</p></div>
    <div class="snippet after"><b>${icon('star',17)}${topic.answer?'深度优化后':'免费改写后'}${topic.answer?'<button data-action="basis">查看依据</button>':''}</b>
    <p>${after.split(topic.highlight).map(typeset).join(`<mark>${typeset(topic.highlight)}</mark>`)}</p></div>`;
  $('#case-number').textContent=`改写示例 ${index+1} / ${sample.topics.length}`;
}

function refreshHome() {
  const internship=!!sample.availability;
  $('.modes').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed', (b.dataset.mode==='intern')===internship));
  const message=internship
    ? ['从实习和项目中挑出相关经历，','写清你解决了什么问题。']
    : ['回顾工作中的关键决策，','写清它给业务带来了什么变化。'];
  $('#promise').innerHTML=message.map(line=>`<span>${line}</span>`).join('');
  $('#roles').querySelectorAll('button').forEach(b=>{
    const option=cases.find(c=>c.track===b.dataset.track && !!c.availability===internship);
    b.dataset.role=option.id;
    b.setAttribute('aria-pressed',option===sample);
  });
  $('#profile').textContent=sample.name+'  /  '+(internship?'实习简历':'正职简历');
  $('.case-head strong').textContent=sample.role;
  showCase(shown);
  $('[data-action="start"]').innerHTML=(started?'继续'+steps[step]:'体验这份简历')+icon('arrow',20);
  $('#entry-note').textContent=started?`${sample.name} · 本页已保留上次的选择`:entryNote;
}
function jobDescription() {
  dialog(sample.role,`<div class="job">
    <div class="job-meta"><small>虚构 JD</small>${sample.job}</div>
    <p>${sample.context}</p>
    <h3>岗位职责</h3>
    ${sample.topics.map((t,i)=>`<section class="t${i}"><strong>${t.duty}</strong><p>${t.detail}</p></section>`).join('')}
    <h3>任职要求</h3><ul>${(sample.availability?[...sample.requirements,sample.availability.requirement]:sample.requirements).map(t=>`<li>${t}</li>`).join('')}</ul>
    <button class="primary" data-action="close">返回${$('#landing').hidden?'简历':'示例'}</button>
  </div>`,true);
}

function setupHome() {
  document.querySelectorAll('.modes button').forEach((b,i)=>b.insertAdjacentHTML('afterbegin',icon(i?'work':'school',21)));
  $('[data-action="cycle"]').insertAdjacentHTML('beforeend',icon('arrow',16));
  $('#landing [data-action="jd"]').insertAdjacentHTML('beforeend',icon('file',15));
  $('[data-action=previous]').insertAdjacentHTML('afterbegin',icon('back',16));
}
function showHome(push=true) {
  if(push && history.state?.step!==null)history.pushState({step:null,id:sample.id},'',caseLink());
  clearTimeout(timer);$('#toast').textContent='';
  document.body.dataset.step='home';
  $('#workbench').hidden=true;
  $('#landing').hidden=false;
  $('#steps').hidden=true;
  refreshHome();
  window.scrollTo(0,0);
  if(push || started)$('#welcome').focus({preventScroll:true});
}

function render() {
  document.body.dataset.step = step;
  $('#steps').innerHTML = steps.map((label,i)=>`<button data-go="${i}" ${step===i?'aria-current="step"':''} class="${state.visited.includes(i)&&step!==i?'past':''}"><span>${state.visited.includes(i)&&step!==i?icon('check',15):i+1}</span>${label}</button>`).join('');
  $('.peek').textContent=['查看原稿','预览改稿','预览改稿','查看定稿'][step];
  if($('#inline-paper'))$('#workbench').prepend($('#paper'));
  preview();
  $('#controls').innerHTML = (step?`<div class="job-strip"><strong>${sample.role}</strong><button class="text" data-action="jd">完整 JD ${icon('file',16)}</button></div>`:'')+[target,advice,deep,done][step]();
  positionPaper();
  if(step===1||step===2){
    document.querySelectorAll('.choice details').forEach((d,i)=>{
      d.ontoggle=()=>{if(d.isConnected)state.open[step][i]=d.open;};
    });
  }
}
function go(to,push=true) {
  started=true;
  $('#workbench').hidden=false;
  $('#landing').hidden=true;
  $('#steps').hidden=false;
  if(to===3 && step!==3 && push) returnStep=step===0?2:step;
  step=to; original=false; focus=to===0?shown:-1;
  if(!state.visited.includes(to)){
    state.visited.push(to);
    if(to===1)state.open[1]=sample.topics.map((_,i)=>i===shown);
  }
  if(push && history.state?.step!==to)history.pushState({step,returnStep,id:sample.id},'','#'+['role','suggestions','details','finish'][step]);
  render();
  window.scrollTo(0,0);
  const h=$('#controls h1');h.tabIndex=-1;h.focus({preventScroll:true});
}
function say(message) {
  clearTimeout(timer);$('#toast').textContent=message;
  timer=setTimeout(()=>$('#toast').textContent='',2700);
}
function dialog(title,body,wide=false) {
  modal.className=wide?'wide':'';
  modal.innerHTML=`<header><h2 id="modal-title">${title}</h2><button class="square" data-action="close" aria-label="关闭">${icon('close',21)}</button></header><div class="dialog-body">${body}</div>`;
  if(!modal.open){
    history.pushState({...history.state,overlay:true},'',location.href);
    modal.showModal();
  }
  modal.scrollTop=0;
}
async function copy(text,message) {
  try {await navigator.clipboard.writeText(text);say(message);}
  catch {
    dialog('长按或选中复制',`<textarea readonly aria-label="待复制内容">${safe(text)}</textarea>`);
    $('dialog textarea').select();
  }
}
async function pdf(button) {
  button.disabled=true;button.textContent='正在排版…';
  try {
    const text=output(), filename=`${sample.name}-${sample.role}.pdf`;
    const {makePDF} = await import('./export.js');
    const blob=await makePDF(text);
    if(!button.isConnected || modal.open || !$('#landing').hidden)return;
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a');
    a.href=url;a.download=filename;a.textContent='打开 PDF';a.target='_blank';a.rel='noopener';
    dialog('PDF 已准备好','<p>如果浏览器没有开始下载，请点下方链接。在手机上也可以打开文档后选择「存储到文件」。</p>');
    a.className='primary';$('.dialog-body').append(a);a.click();
    a.removeAttribute('download');
    modal.addEventListener('close',()=>setTimeout(()=>URL.revokeObjectURL(url),60000),{once:true});
  } catch(error) {
    dialog('未能导出 PDF',`<p>${safe(error.message)}</p><p>可以返回编辑定稿，或复制全文。</p>`);
  } finally {
    button.disabled=false;button.innerHTML='下载 PDF'+icon('download',20);
  }
}
function interact(action,button) {
  switch(action) {
    case 'close': modal.close();break;
    case 'home':showHome();break;
    case 'start':go(step);break;
    case 'switch':showHome();$('.modes').scrollIntoView({block:'center'});$('#roles [aria-pressed=true]').focus({preventScroll:true});break;
    case 'mode':
    case 'role': {
      const next=action==='mode'?cases.find(c=>c.track===sample.track && !!c.availability===(button.dataset.mode==='intern')).id:button.dataset.role;
      selectRole(next);
      history.replaceState({step:null,id:sample.id},'',caseLink());
      refreshHome();break;
    }
    case 'previous':case 'cycle': {
      const y=button.getBoundingClientRect().top;
      showCase((shown+(action==='cycle'?1:-1)+sample.topics.length)%sample.topics.length);
      const delta=button.getBoundingClientRect().top-y;
      if(delta && $('.case-head').getBoundingClientRect().top<0)window.scrollBy(0,delta);
      break;
    }
    case 'basis':{
      const topic=sample.topics[shown];
      dialog('这处改写的依据',`<div class="job"><small>虚构示例</small><h3>原稿</h3><p>${topic.raw}</p>
        <h3>免费改写</h3><p>${topic.rewrite}</p><h3>追问</h3><p>${topic.question}</p><h3>${sample.name}的回答</h3><p>${topic.answer}</p>
        <h3>写进简历</h3><p>${topic.refined||topic.rewrite+topic.result}</p>
        ${topic.evidence?'<h3>实验记录 · 留作面试准备</h3><p>'+topic.evidence+'</p>':''}<button class="primary" data-action="close">返回示例</button></div>`);break;
    }

    case 'next': go(step+1);break;
    case 'orig': case 'now': original=action==='orig';preview();$(`[data-action="${action}"]`).focus({preventScroll:true});break;
    case 'peek': dialog($('.peek').textContent,sheet(step),true);break;
    case 'expand': dialog(original||!step?'原始简历':'当前简历',sheet(original?0:step),true);break;
    case 'jd':jobDescription();break;
    case 'share':dialog('分享体验',`<p>对方会从首页的「${sample.role}」示例开始。你的选择和编辑内容不会随链接发送。</p><input readonly aria-label="体验链接" value="${safe(caseLink())}"><button class="primary" data-action="link">${icon('link')}复制体验链接</button>`);break;
    case 'link':modal.close();copy(caseLink(),'体验链接已复制');break;
    case 'raw':dialog('原始简历',sheet(0),true);break;
    case 'about':dialog('关于这次体验','<p>人物、公司、岗位说明和数据均为虚构。修改建议和追问使用预先写好的内容，选择不同，定稿也会不同。体验不调用生成服务，不收费。</p><p>修改只保留在当前页面，刷新前请先下载 PDF。</p>');break;
    case 'all':state.selected.fill(!state.selected.every(Boolean));original=false;render();$('[data-action="all"]').focus({preventScroll:true});break;
    case 'copy':copy(output(),'定稿全文已复制');break;
    case 'restore': {
      const id=button.dataset.version;
      if(!state.versions.includes(id))return;
      const flags=Array.from(id,v=>v==='1');
      const split=sample.topics.length;
      state.selected=flags.slice(0,split);
      state.extra=flags.slice(split);
      original=false;
      render();
      window.scrollTo(0,0);
      if(manual()===undefined)interact('edit');
      else say('已恢复手改版和对应选择');
      break;
    }
    case 'edit':dialog('编辑定稿',`<p>保存后才会更新定稿。修改与当前选择一起保留，刷新后清空。</p><textarea aria-label="定稿全文" maxlength="4000" spellcheck="false">${safe(state.pending[key()]??output())}</textarea><button data-action="save" class="primary">保存修改</button>`,true);
      $('dialog textarea').oninput=e=>{
        e.target.setCustomValidity('');
        if(e.target.value===output())delete state.pending[key()];
        else state.pending[key()]=e.target.value;
        rememberVersion();
      };break;
    case 'save': {
      const area=$('dialog textarea'), value=area.value.trim();
      if(!value){area.setCustomValidity('请保留简历正文');area.reportValidity();return;}
      delete state.pending[key()];
      if(value===lines(3))delete state.edits[key()];else state.edits[key()]=value;
      rememberVersion();
      modal.close(); original=false;render();say('定稿已更新');break;
    }
    case 'pdf':pdf(button);break;
    case 'reset':dialog('重新体验？','<p>将清空当前岗位的选择和手动修改，其他岗位不受影响。需要保留时，请先下载 PDF。</p><button class="primary" data-action="again">确认重来</button>');break;
    case 'again':history.replaceState({...history.state,overlay:false},'',location.href);
      modal.close();state=clean();shown=0;returnStep=2;go(0);break;
  }
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button,[data-action],[data-go]');
  if(!button)return;
  const {go:to,match,toggle,action}=button.dataset;
  if(action==='home')e.preventDefault();
  if(to!==undefined){e.preventDefault();go(+to);return;}
  if(match!==undefined || toggle!==undefined) {
    const top=button.getBoundingClientRect().top;
    const opened=[...document.querySelectorAll('.choice details')].map(d=>d.open);
    if(match!==undefined)focus=focus===+match?-1:+match;
    else {
      const flags=step===1?state.selected:state.extra;
      flags[toggle]=!flags[toggle]; original=false;
    }
    render();
    document.querySelectorAll('.choice details').forEach((d,i)=>d.open=opened[i]);
    const current=$(match!==undefined?`[data-match="${match}"]`:`[data-toggle="${toggle}"]`);
    current.focus({preventScroll:true});
    if(match!==undefined)window.scrollBy(0,current.getBoundingClientRect().top-top);
    return;
  }
  interact(action,button);
});
// Let browser Back dismiss the top layer without leaving the current example.
history.scrollRestoration='manual';
modal.addEventListener('close',()=>{
  if(history.state?.overlay && !modal.open)history.back();
  if(!$('#workbench').hidden && $('#inline-paper') && $('[data-action=save]')){
    const pending=state.pending[key()]!==undefined;
    $('#draft-note').hidden=!pending;
    $('[data-action=edit]').innerHTML=icon('edit')+(pending?'继续编辑':'编辑定稿');
    if(pending)say('草稿未保存，可继续编辑');
  }
});
const fromEditor=location.hash==='#start';
selectRole(new URLSearchParams(location.search).get('case'));
history.replaceState({step:null,id:sample.id},'',caseLink());
window.addEventListener('popstate',e=>{
  if(e.state?.overlay){
    history.replaceState({...e.state,overlay:false},'',location.href);
  }
  if(modal.open)modal.close();
  if(e.state?.id===sample.id && e.state.step===($('#landing').hidden?step:null))return;
  selectRole(e.state?.id);
  if(e.state?.step==null)showHome(false);
  else {returnStep=e.state.returnStep??2;go(e.state.step,false);}
});
$('.share').insertAdjacentHTML('afterbegin',icon('share',17));
setupHome();
showHome(false);
if(fromEditor)go(0);
$('[data-action="start"]').disabled=false;
document.body.removeAttribute('aria-busy');
