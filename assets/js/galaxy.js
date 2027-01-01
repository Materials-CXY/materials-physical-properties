(function galaxy(){
  'use strict';
  const DATA=window.MPP_DATA, notes=window.MPP_STAR_NOTES, tours=window.MPP_TOURS;
  const colors=['#ffac76','#68d4ff','#cc9aff','#ffda83'];

  const SESSION='mpp_sixiang_galaxy_tab_v1';
  const demos={'1-12':'晶格振动与膨胀','2-3':'电子在晶格中散射','3-6':'磁矩在外场和热运动下转动','4-12':'入射光与两侧拉曼散射光'};
  let resume;
  try{resume=JSON.parse(sessionStorage.getItem(SESSION));}catch{}
  function returnLink(name){
    document.getElementById('os-return')?.remove();
    if(!resume||name==='galaxy')return;
    if(name==='home')return;
    const banner=document.createElement('div');
    banner.id='os-return';
    const a=document.createElement('a');
    a.href='#/galaxy';
    a.textContent='↶ 返回星图'+(resume.caption?' · '+resume.caption:'');
    const close=document.createElement('button');
    close.type='button';close.textContent='×';close.setAttribute('aria-label','收起返回入口');
    close.onclick=()=>banner.remove();
    banner.append(a,close);document.body.append(banner);
  }

  function mount(root,{renderInline:rich,renderMath,store,save,exam,hasDerivation}){
    const labs=Object.values(window.MPP_SIMS).filter(l=>l?.mount);
    const systems=DATA.chapters.map(c=>({...c,color:colors[c.id-1],sections:c.sections.map(s=>{
      const [name,note]=notes[s.id];
      const qs=exam.filter(q=>q.src===s.id);
      return {...s,name,note,ch:c.id,color:colors[c.id-1],qs,deriv:qs.filter(hasDerivation),
        labs:labs.filter(l=>l.sec===s.id),terms:DATA.terms.filter(t=>t.secId===s.id),
        formulas:DATA.formulas.filter(f=>f.secId===s.id)};
    })}));
    const sections=systems.flatMap(s=>s.sections), section=id=>sections.find(s=>s.id===id);
    const paths=tours.map(t=>({...t,stops:t.stops.map((s,i)=>({...s,key:t.id+'_'+i}))}));
    const allStops=paths.flatMap(t=>t.stops);
    const memory=store.galaxy=Object.assign({recall:{},cursor:{},finished:{}},store.galaxy||{});
    const wrong=exam.filter(q=>store.q.wrong.includes(q.id));
    const missed=()=>allStops.filter(s=>memory.recall[s.key]==='review');
    const state=id=>{
      if(wrong.some(q=>q.src===id)||missed().some(s=>s.sec===id))return 'review';
      if(allStops.some(s=>s.sec===id&&memory.recall[s.key]==='yes'))return 'yes';
      return '';
    };
    const btn=(act,text,cls='',tip='')=>`<button type="button" data-go="${act}" class="${cls}" ${tip?`title="${tip}" aria-label="${tip}"`:''}>${text}</button>`;
    const jump=(href,title,cls='')=>`<a href="#/${href}" class="os-link ${cls}">${title}</a>`;
    const marker=ch=>`<i style="--star:${colors[ch-1]}"></i>`;
    const num=i=>String(i).padStart(2,'0');
    const icon=d=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${d}"/></svg>`;
    const arrow=icon('M4 12h16m-6-6 6 6-6 6');
    const searchIcon=icon('M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6');
    const pauseIcon=icon('M8 5v14M16 5v14'),playIcon=icon('M6 4l13 8-13 8Z');
    document.body.classList.add('os-active');
    root.innerHTML=`<section class="os-shell">
      <div class="os-viewport">
        <canvas tabindex="0" aria-label="三维知识星图。方向键旋转，加减号缩放，Home 返回全景，也可用目录选点。"></canvas>
        <div class="os-heading">
          <div><small>01 — 04　 /　 MATERIALS PHYSICS</small><h1>知识星图</h1></div>
          <div class="os-search">${searchIcon}<input type="search" placeholder="搜索小节、名词、公式…" aria-label="搜索星图"><div class="os-results" hidden></div></div>
        </div>
        <div class="os-locator"></div>
        <div class="os-tools">
          ${btn('wide',icon('M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5'),'','展开或收起星空')}
          ${btn('pause',pauseIcon,'','暂停动效')}
          ${btn('plus','＋','','放大')}${btn('minus','−','','缩小')}
          ${btn('reset',icon('M3 11a9 9 0 1 1 2 7M3 5v6h6'),'','复位当前视角')}
        </div>
        <div class="os-dock">
          ${btn('home','全景')}${systems.map(s=>btn('ch:'+s.id,marker(s.id)+s.short)).join('')}
          ${btn('random',icon('M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 3-2 4-4m4-5c1-2 2-3 4-3h3m-3-3 3 3-3 3'),'','随机飞向一个小节')}
        </div>
        <div class="os-hint">拖动旋转　·　滚轮缩放　·　点击星体飞入</div>
      </div>
      <aside class="os-panel" aria-label="知识星图导航">
        <nav class="os-tabs"></nav>
        <div class="os-resume"></div>
        <div class="os-content"></div>
      </aside>
    </section>`;
    const $=s=>root.querySelector(s);
    const panel=$('.os-content'),search=$('input'),results=$('.os-results'),tabs=$('.os-tabs');
    const space=window.MPP_SPACE($('canvas'),systems,{state,select(n){
      if(view.mode==='flight'&&view.overview){
        const i=view.path.stops.findIndex(s=>s.sec===n.id);
        if(i>=0){
          if(i===view.step)dispatch('overview');
          else dispatch('stop:'+i);
          return;
        }
      }
      if(n.kind==='sat')dispatch(n.action);
      else if(n.kind==='section')dispatch('sec:'+n.id);
      else if(n.kind==='core')dispatch('ch:'+n.ch);
      else dispatch('home');
    }});
    let view={mode:'tours'}, filter='all', detour, previous;

    // Store identifiers only. Rebuild the route and its text from the local course on return.
    function snapshot(){
      const {path,...fields}=view;
      return {fields,route:path?.id,keys:path?.stops.map(s=>s.key),filter,space:space.snapshot(),scroll:panel.scrollTop};
    }
    function unpack(record){
      if(!record?.fields)return;
      const {mode,sec,ch,tab,step,open,qid,count,overview}=record.fields;
      if(!['flight','finish','section','index','review','tours','derive'].includes(mode))return;
      if(ch&&!systems.some(c=>c.id===ch))return;
      if(['section','derive'].includes(mode)&&!section(sec))return;
      if(mode==='derive'&&!section(sec).deriv.some(q=>q.id===qid&&Number.isInteger(count)&&count>=0&&count<=q.steps.length))return;
      const next={mode,ch,sec,tab,qid,count};
      if(mode==='flight'||mode==='finish'){
        const path=record.route==='review'?{id:'review',title:'回看航线',stops:(record.keys||[]).map(k=>allStops.find(s=>s.key===k)).filter(Boolean)}:paths.find(t=>t.id===record.route);
        if(!path?.stops.length||(mode==='flight'&&!path.stops[step]))return;
        return {mode,path,step,open:!!open,overview:!!overview};
      }
      return next;
    }
    function restore(record){
      const next=unpack(record);
      if(!next)return false;
      filter=Object.hasOwn(filters,record.filter)?record.filter:'all';
      go(next,true);
      space.restore(record.space);
      render();
      panel.scrollTop=record.scroll||0;
      return true;
    }
    function remember(){
      const sec=section(scene());
      const caption=(view.mode==='flight'?'第 '+(view.step+1)+' 站　':'')+(sec?.name||'');
      resume={current:snapshot(),detour,previous,caption};
      try{sessionStorage.setItem(SESSION,JSON.stringify(resume));}catch{}
    }

    const scene=()=>view.mode==='flight'?view.path.stops[view.step].sec:view.sec|| (view.ch?'ch'+view.ch:'home');
    const satellite=(name,action,color='#9fdfff')=>({name,action,color});
    function links(s){
      const arr=[satellite('原文','learn:'+s.id),satellite('自测','quiz:'+s.id,'#9bffdb')];
      if(s.labs.length)arr.push(satellite(s.labs.some(l=>l.is3D)?'3D 实验':'实验','tab:lab','#ffd780'));
      if(s.deriv.length)arr.push(satellite('推导','derive:'+s.deriv[0].id,'#ffb680'));
      if(s.formulas.length)arr.push(satellite('公式','tab:formula','#b9b5ff'));
      if(s.terms.length)arr.push(satellite('名词','tab:term','#ffacdd'));
      return arr;
    }
    function navigate(instant=false){
      const id=view.overview?'home':scene(), s=section(id);
      space.fly(id,s&&view.mode!=='flight'?links(s):[],view.path?.stops.map(q=>q.sec),view.step,instant,view.mode==='index'?sections.filter(test[filter]).map(a=>a.id):null);
    }
    function go(next,instant=false){
      if(!instant){
        if(view.mode==='flight'&&!['flight','finish'].includes(next.mode))detour=snapshot();
        if(['flight','finish'].includes(next.mode))detour=null;
        if(['section','derive'].includes(next.mode)){
          if(view.mode!=='flight'&&!(view.mode==='section'&&next.mode==='section'&&next.sec===view.sec))previous=snapshot();
        }else previous=null;
      }
      view=next;
      $('.os-shell').classList.remove('os-wide');
      render();navigate(instant);
    }
    function routeBar(path,step){
      return `<div class="os-track">${path.stops.map((s,i)=>btn('stop:'+i,
        `<b style="--star:${section(s.sec).color}">${memory.recall[s.key]==='yes'?'✓':memory.recall[s.key]==='review'?'↻':i+1}</b><small>${section(s.sec).name}</small>`,
        i===step?'active':'',s.title)).join('')}</div>`;
    }
    function routeList(){
      const [first,...others]=paths;
      const label=t=>Number.isInteger(memory.cursor[t.id])?'继续漫游':memory.finished[t.id]?'再次漫游':'开始漫游';
      return `<div class="os-overline">GUIDED TOUR　/　01</div>
        <h2>${first.title}</h2><p>${first.intro}</p>
        <div class="os-tour-preview">${first.stops.map((s,i)=>btn('preview:'+i,marker(section(s.sec).ch)+section(s.sec).name)).join('')}</div>
        ${btn('tour:'+first.id,label(first)+arrow,'os-primary')}
        <h3>更多航线</h3>
        ${others.map((t,i)=>btn('tour:'+t.id,`<em>${num(i+2)}</em><span><strong>${t.title}</strong><small>${t.stops.length} 站　${[...new Set(t.stops.map(s=>systems[section(s.sec).ch-1].short))].join(' · ')}</small></span>${memory.finished[t.id]?'✓':memory.cursor[t.id]!=null?'继续':arrow}`,'os-row',t.intro)).join('')}
        ${btn('list:derive',`<span><strong>分步推导</strong><small>${exam.filter(hasDerivation).length} 道综合题，逐步回忆</small></span>${arrow}`,'os-row os-bordered')}`;
    }
    function rows(list){
      return list.map(s=>btn('sec:'+s.id,`${marker(s.ch)}<em>${s.id}</em><span>${s.name}</span><small>${state(s.id)==='review'?'回看':state(s.id)==='yes'?'✓':s.labs.some(l=>l.is3D)?'3D':s.deriv.length?'推导':''}</small>`,'os-row os-slim',s.title)).join('');
    }
    const filters={all:'全部',lab:'实验',three:'3D',derive:'推导',term:'名词',formula:'公式'};
    const test={all:s=>true,lab:s=>s.labs.length,three:s=>s.labs.some(l=>l.is3D),derive:s=>s.deriv.length,term:s=>s.terms.length,formula:s=>s.formulas.length};
    function index(){
      const list=sections.filter(s=>(!view.ch||s.ch===view.ch)&&test[filter](s));
      return `<div class="os-overline">STAR INDEX　/　${list.length} 小节</div>
        <h2>${view.ch?systems[view.ch-1].short+'星系':'四章目录'}</h2>
        <div class="os-tags">${Object.keys(filters).map(k=>btn('filter:'+k,filters[k],filter===k?'active':'')).join('')}</div>
        ${view.ch?btn('list:all','← 全部章节','os-back'):''}
        ${rows(list)||'<p>这章没有符合筛选条件的小节。</p>'}`;
    }
    function review(){
      const items=missed(),recalled=allStops.filter(s=>memory.recall[s.key]==='yes').length;
      return `<div class="os-overline">RECALL　/　个人记录</div><h2>再飞一遍</h2>
        <p>已回忆 ${recalled} 站，待回看 ${items.length} 站。自测还有 ${wrong.length} 道错题。</p>
        <div class="os-key"><span>● 已想起</span><span>● 待回看或有错题</span></div>
        ${items.length?btn('again','重飞待回看的站点'+arrow,'os-primary')+rows([...new Set(items.map(s=>section(s.sec)))]):'<p>漫游时选择「再想想」，就能在这里重飞。</p>'}
        ${wrong.length?'<h3>自测错题</h3>'+wrong.map(q=>jump('quiz/question-'+q.id,`${q.src}　${section(q.src).name}　重做 →`)).join(''):''}
        <h3>各条航线 · 已想起</h3>${paths.map(t=>btn('tour:'+t.id,`<span>${t.title}</span><small>${t.stops.filter(s=>memory.recall[s.key]==='yes').length} / ${t.stops.length}</small>`,'os-row os-slim')).join('')}`;
    }
    function actions(s){
      return `<div class="os-tags">${jump(`learn/${s.ch}/${s.id}`,'读原文 ↗')}${jump('quiz/section-'+s.id,'本节自测 · '+s.qs.length)}
        ${s.labs.map(l=>jump('lab/'+l.id,l.is3D?'3D 实验 ↗':'实验 ↗')).join('')}</div>`;
    }
    function detail(s){
      const tabs=[['formula','公式',s.formulas],['term','名词',s.terms],['lab','实验',s.labs],['derive','推导',s.deriv]].filter(a=>a[2].length);
      const tab=view.tab||tabs[0]?.[0];
      const data=tabs.find(t=>t[0]===tab)?.[2]||[];
      const body=data.map(t=>{
        if(tab==='formula')return `<div class="os-note">${rich(t.label)}<div class="os-math">${renderMath(t.tex,true)}</div></div>`;
        if(tab==='term')return `<div class="os-note"><b>${rich(t.term)}</b><p>${rich(t.def)}</p></div>`;
        if(tab==='lab')return jump('lab/'+t.id,`${t.is3D?'3D · ':''}${t.title} ↗`);
        return btn('derive:'+t.id,'分步推导 · '+rich(t.q),'os-link');
      }).join('');
      const related=paths.filter(t=>t.stops.some(a=>a.sec===s.id));
      const group=systems[s.ch-1].sections,pos=group.indexOf(s);
      return `${btn('ch:'+s.ch,`← ${systems[s.ch-1].short}星系　/　${s.id}`,'os-back')}
        <h2>${rich(s.title)}</h2><p>${rich(s.note)}</p>${actions(s)}
        <div class="os-pair">${pos?btn('sec:'+group[pos-1].id,'← 上一节'):''}${pos<group.length-1?btn('sec:'+group[pos+1].id,'下一节 →'):''}</div>
        ${related.map(t=>btn('join:'+t.id,'从这里加入「'+t.title+'」 →','os-link')).join('')}
        <div class="os-tags">${tabs.map(([k,label,a])=>btn('tab:'+k,label+' '+a.length,k===tab?'active':'')).join('')}</div>
        ${body}`;
    }

    function derive(){
      const q=exam.find(q=>q.id===view.qid);
      return `${btn('sec:'+q.src,'← '+section(q.src).name,'os-back')}
        <div class="os-overline">推导　/　${view.count} OF ${q.steps.length}</div>
        <h3>${rich(q.q)}</h3>
        <p>先在纸上写一步，再展开核对。</p>
        ${q.steps.slice(0,view.count).map(t=>`<div class="os-note">${rich(t)}</div>`).join('')}
        ${view.count<q.steps.length?btn('step','展开第 '+(view.count+1)+' 步','os-primary'):jump('quiz/question-'+q.id,'完整作答 →','os-primary')}
        ${view.count?btn('derive:'+q.id,'从头再推一次','os-back'):''}`;
    }
    function flight(){
      const {path,step,open}=view,stop=path.stops[step],s=section(stop.sec);
      return `<div class="os-routetop"><div class="os-overline">${path.title}　/　${num(step+1)} — ${num(path.stops.length)}</div>${btn('overview',view.overview?'飞回本站':'看全程')}</div>
        ${routeBar(path,step)}
        <h2>${stop.title}</h2><p>${rich(stop.link)}</p>
        ${demos[s.id]&&!view.overview?'<small class="os-demo">动态示意 · '+demos[s.id]+'</small>':''}
        <div class="os-question"><b>试着回忆</b><p>${rich(stop.ask)}</p>
        ${open?`<div class="os-answer">${rich(stop.answer)}</div>`:btn('reveal','看答案','os-primary')}</div>
        ${open?`<div class="os-pair">${btn('mark:review','再想想')}${btn('mark:yes','想起来了 →','os-primary')}</div>`:''}
        <div class="os-pair">${step?btn('stop:'+(step-1),'← 上一站','os-back'):''}${btn('skip','稍后回看 →','os-back')}</div>
        ${btn('sec:'+s.id,'查本节概念、公式与实验 →','os-link')}${actions(s)}${btn('home','退出漫游并保留进度','os-back')}`;
    }
    function finish(){
      const t=view.path,count=t.stops.filter(s=>memory.recall[s.key]==='yes').length;
      const remaining=t.stops.findIndex(s=>!memory.recall[s.key]);
      if(remaining>=0)return `<div class="os-overline">${t.title}</div><h2>还有站点没去过</h2>
        <p>接着从第 ${remaining+1} 站「${t.stops[remaining].title}」开始。</p>
        ${btn('stop:'+remaining,'继续漫游','os-primary')}${btn('home','返回航线','os-link')}`;
      return `<div class="os-overline">航线完成　/　${t.title}</div>
        <h2>把这一路讲一遍</h2><p>共 ${t.stops.length} 站，想起 ${count} 站。${t.id==='review'?'按记忆重述每一站的答案。':'试着说出每一站和下一站的联系。'}</p>
        ${t.stops.map(s=>`<details class="os-note"><summary>${memory.recall[s.key]==='yes'?'✓':'↻'}　${s.title}</summary><p>${rich(s.link)}</p>${rich(s.answer)}</details>`).join('')}
        ${count<t.stops.length?btn('retry','只重飞没想起来的站点','os-primary'):''}
        ${btn('home','返回航线','os-link')}`;
    }
    function render(){
      const saved=unpack(detour);
      $('.os-resume').innerHTML=saved?btn('resume','↶ 继续漫游 · 第 '+(saved.step+1)+' 站　'+section(saved.path.stops[saved.step].sec).name):previous?btn('previous','↶ 返回上一处'):'';
      const s=section(scene()),ch=s?.ch||view.ch;
      const mode=view.mode,active=['section','derive','index'].includes(mode)?'index':mode==='review'?'review':'tours';
      tabs.innerHTML=btn('home','漫游',active==='tours'?'active':'')+btn('list:all','目录',active==='index'?'active':'')+btn('review',`回看${missed().length+wrong.length?' · '+(missed().length+wrong.length):''}`,active==='review'?'active':'');
      panel.innerHTML=({tours:routeList,index,review,section:()=>detail(s),derive,flight,finish})[mode]();
      panel.scrollTop=0;
      $('.os-locator').innerHTML=s?`${marker(ch)} ${systems[ch-1].short}　/　${s.id}　${s.name}`:'';
      $('.os-shell').style.setProperty('--accent',colors[ch-1]||'#a3e4ff');
      for(const b of root.querySelectorAll('.os-dock button'))b.classList.toggle('active',b.dataset.go===(ch?'ch:'+ch:'home'));
      const pause=$('[data-go="pause"]');
      pause.innerHTML=space.paused?playIcon:pauseIcon;
      pause.title=space.paused?'恢复动效':'暂停动效';
      pause.setAttribute('aria-label',pause.title);
    }
    function start(path,step=0){
      if(path.id!=='review'){memory.cursor[path.id]=step;save();}
      go({mode:'flight',path,step,open:false});
    }
    function mark(result){
      const {path,step}=view;
      memory.recall[path.stops[step].key]=result;
      if(step+1<path.stops.length){save();start(path,step+1);}
      else{
        if(path.id!=='review'){
          const remaining=path.stops.findIndex(s=>!memory.recall[s.key]);
          if(remaining>=0){memory.cursor[path.id]=remaining;save();go({mode:'finish',path});return;}
          delete memory.cursor[path.id];memory.finished[path.id]=true;
        }
        save();go({mode:'finish',path});
      }
    }

    function dispatch(code){
      const [act,key]=code.split(':');
      const s=section(scene());
      results.hidden=true;
      switch(act){
        case 'resume':{const target=detour;detour=previous=null;restore(target);break;}
        case 'previous':{const target=previous;previous=null;restore(target);break;}
        case 'home':go({mode:'tours'});break;
        case 'random':go({mode:'section',sec:sections[Math.floor(Math.random()*sections.length)].id});break;
        case 'list':filter=key;go({mode:'index'});break;
        case 'filter':filter=key;render();navigate(true);break;
        case 'ch':filter='all';go({mode:'index',ch:Number(key)});break;
        case 'sec':go({mode:'section',sec:key,tab:filter==='derive'&&section(key).deriv.length?'derive':undefined});break;
        case 'tab':go({mode:'section',sec:s.id,tab:key});break;
        case 'learn':location.hash=`#/learn/${s.ch}/${key}`;break;
        case 'quiz':location.hash='#/quiz/section-'+key;break;
        case 'derive':go({mode:'derive',sec:s.id,qid:key,count:0});break;
        case 'step':view.count++;render();panel.scrollTop=panel.scrollHeight;break;
        case 'tour':start(paths.find(t=>t.id===key),memory.cursor[key]||0);break;
        case 'preview':start(paths[0],Number(key));break;
        case 'join':{
          const path=paths.find(t=>t.id===key);start(path,path.stops.findIndex(a=>a.sec===s.id));break;
        }
        case 'overview':view.overview=!view.overview;render();navigate();break;
        case 'stop':start(view.path,Number(key));break;
        case 'reveal':view.open=true;render();$('.os-question').scrollIntoView({block:'nearest'});break;
        case 'skip':mark('review');break;
        case 'mark':mark(key);break;
        case 'review':go({mode:'review'});break;
        case 'again':case 'retry':start({id:'review',title:'回看航线',stops:act==='again'?missed():view.path.stops.filter(a=>memory.recall[a.key]==='review')});break;
        case 'plus':space.zoom(.78);break;
        case 'minus':space.zoom(1.27);break;
        case 'reset':navigate();break;
        case 'pause':{const y=panel.scrollTop;space.pause();render();panel.scrollTop=y;break;}
        case 'wide':$('.os-shell').classList.toggle('os-wide');break;
      }
    }
    root.onclick=e=>{
      const button=e.target.closest('button[data-go]');
      if(button){
        if(results.contains(button))search.value='';
        dispatch(button.dataset.go);
      }else if(!e.target.closest('.os-search'))results.hidden=true;
    };
    search.oninput=search.onfocus=()=>{
      const str=search.value.trim().toLowerCase();
      if(!str){results.hidden=true;return;}
      const list=sections.map(s=>{
        const primary=[s.id,s.name,s.title,...s.terms.map(t=>t.term),...s.formulas.map(f=>f.label),...s.labs.map(l=>l.title)];
        const rank=primary.some(t=>t===str)?3:primary.join(' ').toLowerCase().includes(str)?2:
          (s.note+' '+s.search+' '+s.formulas.map(f=>f.tex).join(' ')).toLowerCase().includes(str)?1:0;
        return {s,rank};
      }).filter(v=>v.rank).sort((a,b)=>b.rank-a.rank).map(v=>v.s);
      results.hidden=false;results.innerHTML=rows(list.slice(0,15))||'<p>没有找到相关小节</p>';
    };
    search.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing&&!results.hidden){results.querySelector('button')?.click();search.blur();}
      if(e.key==='Escape'){results.hidden=true;search.blur();}
    };
    const escape=e=>{if(e.key==='Escape')$('.os-shell').classList.remove('os-wide');};
    document.addEventListener('keydown',escape);
    window.addEventListener('pagehide',remember);
    detour=resume?.detour;previous=resume?.previous;
    if(!restore(resume?.current))go(view,true);
    return ()=>{
      remember();window.removeEventListener('pagehide',remember);
      space.destroy();document.body.classList.remove('os-active');document.removeEventListener('keydown',escape);root.onclick=null;
    };
  }
  window.MPP_GALAXY={mount,returnLink};
})();
