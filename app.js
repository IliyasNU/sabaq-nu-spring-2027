const $=q=>document.querySelector(q),app=$('#app'),modal=$('#modal'),key='sabaq.v1'
const ico=(n,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||IC.book}</svg>`
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
let S={version:1,done:{},scores:{},marks:{},notes:{},answers:{},pos:{},days:{},last:'0-0',game:true,goal:3,font:18},route='',reading='',timer,session=null
try{Object.assign(S,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
const save=()=>{try{localStorage.setItem(key,JSON.stringify(S))}catch{toast('Нет доступа к хранилищу. Скачайте копию в настройках.')}}
const date=(n=0)=>{let d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
const items=B.flatMap((b,i)=>b.chapters.map((c,j)=>Object.assign(c,{b,i,j,id:i+'-'+j})))
const by=id=>items.find(c=>c.id===id)
const qs=items.flatMap(c=>c.quiz.map(q=>Object.assign(q,{c})))
const count=i=>items.filter(c=>(i==null||i===c.i)&&c.j<c.b.total&&S.done[c.id]).length

const bookCount=qs.length
const familySize={}
extra.forEach(([id,course,ch,f,q,opts,k,a,level],index)=>{
 let c=B[course].chapters[ch-1],family=course+'-'+f
 familySize[family]=(familySize[family]||0)+1
 let item={id,c,f,family,n:'S'+String(index+1).padStart(4,'0'),q:'<p>'+esc(q)+'</p>',opts:opts.map(o=>'<p>'+esc(o)+'</p>'),key:k,a:'<p>'+esc(a)+'</p>',level}
 qs.push(item);c.quiz.push(item)
})
const ix=new Map(qs.map(q=>[q.id,q]))
const strip=s=>s.replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replaceAll('&lt;','<').replaceAll('&gt;','>').replace(/\s+/g,' ').trim()
qs.forEach(q=>{
 q.mod=modules[q.c.i].findIndex(([k])=>q.c.j<k)
 q.family??=q.id
 q.stem=strip(q.q).slice(0,82)
 q.search=(q.n+' '+q.c.title+' '+(q.f||'')+' '+strip(q.q)).toLowerCase()
})
function randomize(arr){
 let r=arr.slice()
 for(let n=r.length-1;n>0;n--){let k=Math.floor(Math.random()*(n+1));[r[n],r[k]]=[r[k],r[n]]}
 return r
}
function sample(pool,n,previous=[]){
 let old=new Set(Array.isArray(previous)?previous:[]),chosen=[],used=new Set(),stems=new Set()
 const shuffled=randomize(pool)
 for(const left of [shuffled.filter(q=>!old.has(q.id)),shuffled.filter(q=>old.has(q.id))]){
 while(chosen.length<n&&left.length){
  let prev=chosen.length
  for(let j=0;j<left.length&&chosen.length<n;){
   let q=left[j]
   if(used.has(q.family)||stems.has(q.stem)){j++;continue}
   chosen.push(q);used.add(q.family);stems.add(q.stem);left.splice(j,1)
  }
  used.clear()
  if(chosen.length===prev)stems.clear()
 }
 }
 const variant=randomize(chosen)
 if(variant.length>1 && variant.every((q,i)=>q.id===previous?.[i]))variant.push(variant.shift())
 return variant
}
const titleFor=q=>q.f||('Глава '+(q.c.j+1))
const totalNew=extra.length
let filter={course:0,module:-1,chapter:-1,kind:'all',source:'all',status:'all',limit:10,exam:false,search:'',page:0}
function filtered(f){
 return qs.filter(q=>q.c.i===f.course&&(f.module<0||q.mod===f.module)&&(f.chapter<0||q.c.j===f.chapter)
 &&(f.kind==='all'||(q.opts.length?'test':'open')===f.kind)
 &&(f.source==='all'||(q.f?'new':'book')===f.source)
 &&(f.status==='all'||(passed(q)?'passed':S.scores[q.id]===0?'errors':'fresh')===f.status)
 &&(!f.search||q.search.includes(f.search.trim().toLowerCase())))
}
function options(arr,v){return arr.map(([k,t])=>`<option value="${k}" ${v==k?'selected':''}>${esc(t)}</option>`).join('')}
function field(key,title,opts){
 return `<label>${title}<select data-filter="${key}" id="f-${key}" ${filter.exam&&key==='kind'?'disabled':''}>${options(opts,filter[key])}</select></label>`
}
function practice(){
 let f=filter,b=B[f.course],m=modules[f.course]
 let scope=qs.filter(q=>q.c.i===f.course)
 return `<div class="bankHead row"><h1>Банк вопросов</h1><div class="actions">${action('errors',ico('rotate-ccw',17)+'Ошибки · '+qs.filter(q=>S.scores[q.id]===0).length,'btn')}${action('quick',ico('zap',17)+'Тест дня','btn')}</div></div>
 <p class="bankintro">${qs.length.toLocaleString('ru-RU')} заданий с учётом вариантов · 27 модулей · 5 курсов</p>
 ${session&&!session.finished&&session.idx<session.set.length?link('practice/run',ico('play',17)+'Продолжить квиз · '+(session.idx+1)+' из '+session.set.length,'btn resume'):''}
 <div class="subjects">${B.map((b,i)=>action('subject:'+i,`<img alt="" src="${i}.svg"><span>${b.code}<small>${qs.filter(q=>q.c.i===i).length} заданий</small></span>`,i===f.course?'selected':'' )).join('')}</div>
 <div class="labgrid"><section class="box filters"><div class="row"><h2>${b.name}</h2>${action('clear','Сбросить','purple')}</div>
 <div class="fields">
 ${field('module','Модуль',[[-1,'Все модули'],...m.map(([n,title],i)=>[i,(i+1)+'. '+title])])}
 ${field('chapter','Глава',[[-1,'Все главы'],...b.chapters.slice(0,b.total).filter(c=>f.module<0||m.findIndex(([n])=>c.j<n)===f.module).map(c=>[c.j,(c.j+1)+'. '+c.title])])}
 ${field('kind','Тип заданий',[['all','Смешанный'],['test','С выбором ответа'],['open','С самопроверкой']])}
 ${field('source','Источник',[['all','Весь банк'],['new','Экзаменационные задачи'],['book','Учебник 3.1']])}
 ${field('status','Статус',[['all','Любой'],['fresh','Ещё не решал'],['errors','На повторение'],['passed','Освоено']])}
 ${field('limit','Размер квиза',[5,10,15,20,30,50].map(n=>[n,n+' вопросов']))}
 </div>${notice(f.course)}
 </section>
 <aside class="box launcher"><div class="mode">${action('mode:0','Тренировка',f.exam?'':'picked')}${action('mode:1','Контрольная',f.exam?'picked':'')}</div>
 <p>${f.exam?'Вопросы с выбором ответа. Можно менять ответы до сдачи. Оценка и разбор в конце.':'Сразу увидишь разбор. В открытых заданиях сравни своё решение с образцом и оцени себя.'}</p>
 <div id="stats"></div>${action('draw',ico('play',16)+'Собрать квиз','btn primary full')}<small>Случайная выборка без повторов внутри квиза.</small></aside></div>
 <div class="row section browseTitle"><h2>Вопросы <span id="foundCount"></span></h2><input type="search" id="banksearch" placeholder="Поиск по теме или тексту" aria-label="Поиск по вопросам" value="${esc(f.search)}"></div><div id="catalog"></div>
 <details class="more"><summary>Как устроен банк</summary><p>${bookCount} заданий из учебников и ${totalNew} новых заданий. Среди них есть числовые варианты и разные задания к одним кейсам. Сначала квиз выбирает разные типы задач, затем добавляет варианты. Все задания с пометкой «Экзаменационные» составлены для тренировки и не являются официальными вопросами NU.</p><p>Обозначение «/» между ответами разделяет значения в порядке, указанном в условии. В контрольной каждый верный ответ даёт один балл. Штрафа за ошибку нет.</p></details>`
}
function catalog(){
 let pool=filtered(filter),n=pool.length,m=Math.min(filter.limit,n),pages=Math.ceil(n/10)
 if(filter.page>=pages)filter.page=0
 let start=filter.page*10
 $('#foundCount').textContent=n
 $('#stats').innerHTML=`<div class="row"><strong>Освоено</strong><span>${pool.filter(passed).length} из ${n}</span></div>${progress(pool.filter(passed).length,n)}<small>${pool.filter(q=>q.opts.length).length} с выбором ответа · ${pool.filter(q=>!q.opts.length).length} открытых</small>`
 let launchButton=$('[data-a="draw"]');launchButton.disabled=!n;launchButton.innerHTML=ico('play',16)+(n?'Начать квиз · '+m:'Нет заданий')
 $('#catalog').innerHTML=n?`<div class="box rows">${pool.slice(start,start+10).map(q=>`<button class="listing" data-a="single:${q.id}"><span><small>${q.n} · Глава ${q.c.j+1} · ${q.f?esc(q.f):'Учебник'} · ${q.opts.length?'Тест':'Самопроверка'}${familySize[q.family]>2?' · Вариант '+q.id.split('-').pop():''}</small><span>${esc(strip(q.q))}</span></span><b class="${passed(q)?'ok':''}">${ico(passed(q)?'circle-check':S.scores[q.id]===0?'rotate-ccw':'play',18)}</b></button>`).join('')}</div>
 <div class="row pages">${action('page:prev','Назад','btn')}<span>${filter.page+1} / ${pages}</span>${action('page:next','Дальше','btn')}</div>`:'<div class="box empty">Подходящих заданий нет. Измени фильтры или попробуй другой модуль.</div>'
 if(n){$('[data-a="page:prev"]').disabled=!filter.page;$('[data-a="page:next"]').disabled=filter.page+1>=pages}
}
function updateBank(){S.bankFilter={...filter};save();app.innerHTML=practice();catalog()}
function openBank(i,chapter=-1){
 filter={course:i,module:chapter<0?-1:modules[i].findIndex(([k])=>chapter<k),chapter,kind:'all',source:'all',status:'all',limit:10,exam:false,search:'',page:0}
 S.bankFilter={...filter};save();if(location.hash==='#practice')updateBank();else location.hash='practice'
}
document.addEventListener('change',e=>{
 let f=e.target.dataset.filter
 if(!f)return
 filter[f]=['module','chapter','limit'].includes(f)?Number(e.target.value):e.target.value
 if(f==='module')filter.chapter=-1
 filter.page=0;updateBank()
})
function draw(f){
 let pool=filtered(f)
 if(!pool.length){toast('В этой выборке больше нет вопросов. Фильтры сброшены.');return openBank(f.course)}
 let selected=sample(pool,f.limit,S.recent||[])
 if(f.exam&&selected.some(q=>!q.opts.length))return
 S.bankFilter={...f};launch(selected,f)
}
function exam(){
 let t=session,q=t.set[t.idx],answers=t.picks,done=answers.filter(x=>x!=null).length
 if(t.finished){
  return `<section class="test box"><div class="row"><h2>Результаты контрольной</h2>${link('practice','К банку','purple')}</div>
  <h1>${t.ok} / ${t.set.length} · ${Math.round(t.ok*100/t.set.length)}%</h1>
  <div class="actions">${action('again','Новый вариант','btn primary')}${t.ok<t.set.length?action('mistakes','Разобрать ошибки','btn'):''}</div>
  ${t.set.map((x,j)=>`<details class="review"><summary class="${x.key===answers[j]?'ok':'fail'}">${j+1}. ${titleFor(x)} · ${x.key===answers[j]?'Верно':answers[j]==null?'Пропуск':'Ошибка'}</summary><div class="prose">${x.q}<b>Твой ответ</b>${x.opts[answers[j]]||'<p>Нет ответа</p>'}<b>Правильный ответ</b>${x.opts[x.key]}<div class="feedback">${x.a}</div></div></details>`).join('')}</section>`
 }
 return `<section class="test box"><div class="row">${link('practice','К банку','purple')}<strong>Контрольная · ${done} из ${t.set.length}</strong></div>${progress(done,t.set.length)}
 <div class="jump">${t.set.map((x,j)=>action('move:'+j,j+1,(answers[j]!=null?'marked ':'')+(j===t.idx?'here':''))).join('')}</div>
 <small>${q.c.b.code} · Глава ${q.c.j+1} · ${q.n}</small><div class="prose question">${q.q}</div>
 ${q.opts.map((o,j)=>`<button aria-pressed="${answers[t.idx]===j}" class="option ${answers[t.idx]===j?'selected':''}" data-a="select:${j}"><b>${'ABCDE'[j]}</b><div>${o}</div></button>`).join('')}
 <div class="actions">${t.idx?action('move:'+(t.idx-1),'Назад','btn'):''}${t.idx+1<t.set.length?action('move:'+(t.idx+1),'Дальше','btn primary'):''}${action('submit','Сдать работу','btn')}</div></section>`
}
function finishPaper(){
 let t=session
 if(!t||t.finished)return
 t.ok=0
 t.set.forEach((q,j)=>{let ok=t.picks[j]===q.key;t.ok+=Number(ok);S.scores[q.id]=Number(ok)})
 if(t.picks.some(x=>x!=null))S.days[date()]=true
 t.finished=true;S.run=null;save();modal.close();render()
}

function restoreRun(){
 let a=S.run
 if(!a||!Array.isArray(a.ids)||!a.ids.length||!Number.isInteger(a.idx)||a.idx<0||a.idx>=a.ids.length||!Number.isInteger(a.ok))return
 let set=a.ids.map(id=>qs.find(q=>q.id===id))
 if(set.every(Boolean))session={set,idx:a.idx,ok:a.ok,result:a.result,reveal:a.reveal,chosen:a.chosen,config:a.config,picks:Array.isArray(a.picks)?a.picks:[]}
}
restoreRun()
function persistRun(){
 let {set,idx,ok,result,reveal,chosen,config,picks}=session
 S.run=idx>=set.length?null:{ids:set.map(q=>q.id),idx,ok,result,reveal,chosen,config,picks}
 save()
}
const passed=q=>S.scores[q.id]===1
const xp=()=>count()*30+qs.filter(passed).length*10
const streak=()=>{let j=S.days[date()]?0:1,k=0;while(j<3650&&S.days[date(-j++)])k++;return k}
const dayLabel=n=>n%100>=11&&n%100<=14?'дней':n%10===1?'день':n%10>=2&&n%10<=4?'дня':'дней'
const action=(a,label,cls='',title='')=>`<button type="button" class="${cls}" data-a="${a}" title="${title}" ${title?'aria-label="'+title+'"':''}>${label}</button>`
const ib=(a,icon,label,cls='')=>action(a,ico(icon),'icon '+cls,label)
const link=(href,text,cls='')=>`<a class="${cls}" href="#${href}">${text}</a>`
const progress=(n,m)=>`<div class="meter"><i style="width:${m?100*n/m:0}%"></i></div>`
const notice=i=>i<2?'':`<details class="policy"><summary>Правила использования материалов с ИИ</summary>${['В исторической программе CSCI 307 для использования ИИ требовалось разрешение.','В программе PHIL 210 Донована Кокса запрещено любое использование ИИ в связи с курсом. Если правило действует, исключите этот учебник из подготовки к курсу.','По исторической программе KAZ 201 работа, выполненная ИИ, считается нарушением.'][i-2]} Сверьтесь с текущим силлабусом. Не сдавайте примеры от своего имени.</details>`
function toast(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').className='show';timer=setTimeout(()=>$('#toast').className='',3200)}
function popup(title,body){modal.onchange=null;modal.innerHTML=`<div class="row"><h2>${title}</h2>${ib('close','x','Закрыть')}</div>${body}`;if(!modal.open)modal.showModal()}
function header(){
 const nav=[['','layout-grid','Обзор'],['courses','library','Курсы'],['practice','brain','Практика'],['saved','bookmark','Закладки']]
 let current=route.split('/')[0];if(['book','read'].includes(current))current='courses'
 $('#bar').innerHTML=`<div class="top wrap">${link('',`<svg width="38" height="38" viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="12" fill="#6645ef"/><path fill="white" d="M8 10Q14 10 19 14V31Q14 27 8 27ZM32 10Q26 10 21 14V31Q26 27 32 27Z"/><path fill="#c9bfff" d="M21 14L28 8V24L21 30Z"/></svg>Sabaq`,'brand')}
 <nav>${nav.map(([p,ic,t])=>link(p,ico(ic,19)+t,current===p?'current':'')).join('')}</nav>
 <div class="tools">${ib('search','search','Поиск по учебникам')}${ib('settings','settings','Настройки')}${action('profile','И','avatar','Мой прогресс')}</div></div>`
}
function goal(){
 let dow=(new Date().getDay()+6)%7,n=0
 let days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map((t,j)=>{let done=S.days[date(j-dow)];if(done)n++
 return `<div class="day ${j==dow?'today':''} ${done?'active':''}"><span>${t}</span><b>${done?ico('check',16):j==dow?'<i></i>':''}</b></div>`}).join('')
 return `<aside class="goal box"><div class="row"><h3>${ico('target',24)} Цель недели</h3>${ib('target','pencil','Изменить цель')}</div>
 <div class="num">${n} <span>из ${S.goal} ${S.goal===1?"дня":"дней"}</span></div><div class="days">${days}</div>
 <div class="tip">${n>=S.goal?'Цель достигнута! Продолжай в своём темпе.':S.days[date()]?'Сегодняшнее занятие засчитано.':'Заверши главу или ответь на вопрос, чтобы засчитать день.'}</div></aside>`
}
function cards(){return `<div class="cards">${B.map((b,i)=>{let n=count(i);return link('book/'+i,`<div class="art"><img src="${i}.svg" alt=""><span>${b.code}</span></div><div class="inside"><h3>${b.name}</h3>
 <div class="row"><small>${n} из ${b.total} глав</small><strong>${Math.round(n/b.total*100)}%</strong></div>${progress(n,b.total)}</div>`,'course box c'+i)}).join('')}</div>`}
function home(){
 let c=by(S.last)||items[0]
 if(S.done[c.id])c=items.find(x=>x.i===c.i&&x.j<c.b.total&&!S.done[x.id])||items.find(x=>x.j<x.b.total&&!S.done[x.id])||c
 return `<div class="row headline"><h1>Моё обучение</h1>${S.game?`<div class="chips">${action('profile',ico('flame')+streak()+' '+dayLabel(streak()),'burn')}${action('profile',ico('zap')+xp()+' XP','energy')}</div>`:''}</div>
 <div class="hero"><section class="night"><div class="tag">${ico('book-open',17)} ${c.b.code} <b>·</b> Глава ${c.j+1} из ${c.b.total}</div><h2>${c.b.name}</h2><div class="subtitle">${c.id==='0-0'?'Архитектура компьютера и основы ОС':esc(c.title)}</div>${link('read/'+c.id,ico('play',17)+(S.started||count()?'Продолжить чтение':'Начать обучение'),'btn white')}</section>${goal()}</div>
 <div class="row section"><h2>Мои курсы</h2>${link('courses','Все курсы','purple')}</div>${cards()}
 <div class="row section"><h2>Быстрая практика</h2></div><div class="quick">${link('practice',ico('library',26)+'<span>Квизы по модулям<small>Банк вопросов · '+qs.length+'</small></span>','box bankcard')}${action('quick',ico('brain',26)+'<span>Тест дня<small>5 вопросов из разных курсов</small></span>','box')}${action('errors',ico('rotate-ccw',25)+'<span>Работа над ошибками<small>'+qs.filter(q=>S.scores[q.id]===0).length+' на повторение</small></span>','box')}</div>`
}

function mark(c){return ib('mark:'+c.id,'bookmark',S.marks[c.id]?'Убрать закладку':'В закладки',S.marks[c.id]?'filled':'')}
function list(cs,withNotes=false){
 return `<div class="box rows">${cs.map(c=>`<div class="entry">${link('read/'+c.id,`<b class="badge ${S.done[c.id]?'completed':''}">${S.done[c.id]?ico('check'):c.kind==='Глава'?c.j+1:ico('file-text',18)}</b><span>${esc(c.title)}<small>${c.b.code} · ${c.kind}${c.quiz.length?' · Заданий '+c.quiz.length:''}${S.pos[c.id]&&!S.done[c.id]?' · В процессе':''}</small>${withNotes&&S.notes[c.id]?'<div class="note">'+esc(S.notes[c.id])+'</div>':''}</span>`)}${mark(c)}</div>`).join('')}</div>`
}
function book(i){
 let b=B[i],n=count(i),rest=b.chapters.slice(b.total)
 return `${link('courses','Мои курсы','purple')}<h1>${b.name}</h1><div class="actions"><span>${b.code} · Пройдено ${n} из ${b.total} глав</span><a class="btn" href="${b.code.replace(' ','_')}.pdf" target="_blank">${ico('file-text')} PDF</a>${b.lab?`<a class="btn" download href="${b.code.replace(' ','_')}.zip">${ico('download')} Файлы лабораторных</a>`:''}${action('practice:'+i,ico('brain')+'Практика','btn primary')}</div>${notice(i)}
 <div class="section"><h2>Содержание</h2></div>${list(b.chapters.slice(0,b.total))}
 ${[...new Set(rest.map(c=>c.kind))].map(kind=>`<details class="more"><summary>${kind}</summary>${list(rest.filter(c=>c.kind===kind))}</details>`).join('')}`
}
const audio=c=>c.i===4&&[16,17].includes(c.j)?`<div class="audio"><strong>${ico('headphones')} Тыңдалым · ${c.j+1}</strong><audio controls preload="none" src="KAZ_${c.j+1}.wav"></audio></div>`:''
function reader(c){
 let next=c.b.chapters[c.j+1],isL=c.j<c.b.total
 let finish=()=>isL?action('done:'+c.id,ico(S.done[c.id]?'circle-check':'check')+(S.done[c.id]?'Пройдено':'Завершить главу'),'btn '+(S.done[c.id]?'success':'primary')):''
 return `<div id="line"></div><div class="readerbar"><div class="row">${link('book/'+c.i,ico('list-filter')+c.b.code,'btn')}<div class="tools">${ib('toc','panel-left','Разделы')}${ib('fontsize','type','Размер текста')}${ib('notes','notebook-pen','Заметки',S.notes[c.id]?'filled':'')}${mark(c)}</div></div></div>
 <div class="reader">${notice(c.i)}${audio(c)}<article class="prose" style="font-size:${S.font}px">${c.body}</article><div class="actions foot">${finish()}${c.quiz.length?action('quiz:'+c.id,ico('brain')+'Задания ('+c.quiz.length+')','btn'):''}${isL&&next&&next.j<c.b.total?link('read/'+next.id,'Следующая глава','btn'):link('book/'+c.i,'К содержанию','btn')}</div></div>`
}
function launch(set,config=null){
 if(!set.length)return popup('Повторение','<p>Пока нет ошибок. Здесь появятся вопросы, с которыми возникли трудности.</p>'+action('quick','Тест дня','btn primary'))
 if(session&&!session.finished&&session.idx<session.set.length&&(session.idx>0||session.result!=null||session.picks?.some(x=>x!=null))&&!confirm('Начать другой квиз? Текущий подход будет закрыт. Проверенные ответы сохранятся.'))return
 modal.close();S.recent=set.map(x=>x.id);session={set,idx:0,ok:0,config,picks:[]};persistRun();if(location.hash==='#practice/run')render();else location.hash='practice/run'
}
function quiz(){
 if(session.config?.exam)return exam()
 const {set,idx,ok,result,chosen,reveal}=session,q=set[idx]
 if(!q)return `<section class="box test"><h2>Практика завершена</h2><h1>${ok} из ${idx}</h1><p>Осталось повторить в этом подходе — ${idx-ok}.</p><div class="actions">${link('practice','К практике','btn primary')}${action('retry','Пройти заново','btn') }${session.config?action('again','Новый вариант','btn'):'' }</div></section>`
 let ready=result!=null
 return `<section class="box test"><div class="row">${link('read/'+q.c.id,`${q.c.b.code} · Глава ${q.c.j+1} · ${q.n}`,'purple')}${link('practice','Завершить')}</div><p>Задание ${idx+1} из ${set.length}</p>${progress(idx+Number(ready),set.length)}${audio(q.c)}
 <div class="prose question">${q.id==='4_18.9'?(q.c.body.match(/<em>Соңғы онжылдықта[\s\S]*?<\/em>/)?.[0]||''):''}${q.q}</div>${q.opts.length?q.opts.map((o,j)=>`<button class="option ${ready?j===q.key?'right':j===chosen?'wrong':'':''}" data-a="answer:${j}" ${ready?'disabled':''}><b>${'ABCDE'[j]}</b><div>${o}</div></button>`).join(''):`<textarea data-field="answer" placeholder="Запиши своё решение…" aria-label="Своё решение">${esc(S.answers[q.id]||'')}</textarea>${!reveal?action('reveal','Сверить с разбором','btn primary'):''}`}
 ${ready||reveal?`<div class="feedback"><h3>${ready?result?'Верно':'На повторение':q.f?'Образец и критерии':'Разбор из учебника'}</h3><div class="prose">${q.opts.length?'<b>Правильный ответ</b>'+q.opts[q.key]:''}${q.a}</div></div><div class="actions">${ready?action('next',idx+1===set.length?'Результаты':'Дальше','btn primary'):action('self:1','Получилось','btn primary')+action('self:0','Нужно повторить','btn')}</div>`:''}</section>`
}
function score(ok){
 let t=session,q=t.set[t.idx],was=passed(q)
 if(t.result!=null)return
 t.result=ok;t.ok+=+ok;S.scores[q.id]=+ok;S.days[date()]=true;persistRun();app.innerHTML=quiz()
 if(ok&&!was&&S.game)toast('Верно! +10 XP')
 $('.feedback').scrollIntoView({block:'nearest'})
}

function settings(){
 popup('Настройки',`<div class="setting row"><span>Игровой режим<small>Серия дней, опыт и достижения</small></span>${action('game','<i></i>','switch '+(S.game?'on':''),'Переключить игровой режим')}</div><h3>Сохранение прогресса</h3><p>Главы, заметки и ответы хранятся в этом браузере. Для переноса на другое устройство или перед очисткой данных скачай копию.</p><div class="actions">${action('export',ico('download')+'Скачать копию','btn')+action('import',ico('upload')+'Загрузить','btn')}</div><input id="import" type="file" accept=".json" hidden><p class="tip">Sabaq · Учебники NU, издание 3.1. Перед использованием проверь правила курса в актуальном силлабусе.</p>`)
 $('.switch').setAttribute('aria-pressed',S.game)
 $('#import').onchange=async e=>{
  let file=e.target.files[0];if(!file)return
  try{
   let a=JSON.parse(await file.text())
   if(a.bankFilter&&(!Number.isInteger(a.bankFilter.course)||a.bankFilter.course<0||a.bankFilter.course>4||typeof a.bankFilter.search!=='string'||!Number.isInteger(a.bankFilter.limit)))throw 1
   if(a.version!==1||!by(a.last)||typeof a.game!=='boolean'||!Number.isInteger(a.goal)||a.goal<1||a.goal>7||!Number.isInteger(a.font)||a.font<16||a.font>26)throw 1
   for(let f of ['done','marks','days','notes','answers','pos','scores']){
    if(!a[f]||a[f].constructor!==Object||Object.values(a[f]).some(v=>['answers','notes'].includes(f)?typeof v!=='string':f==='pos'?typeof v!=='number':f==='scores'?![0,1].includes(v):typeof v!=='boolean'))throw 1
   }
   if(confirm('Заменить текущий прогресс данными из выбранной копии?')){S=a;reading="";save();location.reload()}
  }catch{toast('Файл не подходит. Выбери копию прогресса Sabaq.')}
 }
}
function profile(){
 let n=count(),m=qs.filter(passed).length
 popup('Мой прогресс',`<p>Главы · ${n} из 92</p>${progress(n,92)}<p>Задания · ${m} из ${qs.length}</p>${progress(m,qs.length)}
 ${S.game?`<div class="section"><h3>Уровень ${1+Math.floor(xp()/200)} · ${xp()} XP</h3></div><p>Глава даёт 30 XP, освоенное задание — 10 XP. Повторные прохождения не удваивают опыт. Новый уровень каждые 200 XP.</p>${[['book-open','Первая глава',n],['zap','10 верных ответов',m>=10],['flame','3 дня подряд',streak()>=3],['trophy','Полный курс',B.some((b,i)=>count(i)===b.total)]].map(([ic,l,ok])=>`<div class="award ${ok?'earned':''}">${ico(ic)}${l}${ok?ico('check'):''}</div>`).join('')}`:''}<div class="actions">${action('settings','Настройки','btn')}</div>`)
}
function render(){
 modal.close();route=location.hash.slice(1);header()
 let [p,v]=route.split('/'),c=by(v),cs=items.filter(c=>S.marks[c.id]||S.notes[c.id])
 reading='';app.className='wrap'
 if(p==='practice'&&v!=='run'&&S.bankFilter&&S.bankFilter.course>=0&&S.bankFilter.course<5)filter={...filter,...S.bankFilter}
 let body
 if(p==='read'&&c){
  if(c.j<c.b.total){S.last=c.id;S.started=true;save()}
  body=reader(c);app.className='reading'
 }else if(p==='courses')body='<h1>Мои курсы</h1>'+cards()+'<div class="section"><h2>Все главы</h2></div>'+list(items.filter(c=>c.j<c.b.total))
 else if(p==='book'&&B[+v])body=book(+v)
 else if(p==='practice')body=v==='run'&&session?quiz():practice()
 else if(p==='saved')body='<h1>Закладки и заметки</h1>'+(cs.length?list(cs,true):'<div class="box test"><h3>Пока нет закладок</h3><p>Открой главу и нажми значок закладки или запиши заметку.</p>'+link('courses','Открыть курсы','btn primary')+'</div>')
 else body=home()
 app.innerHTML=body;if($("#catalog"))catalog();window.scrollTo(0,0)
 if(p==='read'&&c){
   reading=c.id
   document.querySelectorAll('.prose a[href^="#"]').forEach(a=>a.onclick=e=>{e.preventDefault();let id=decodeURIComponent(a.hash.slice(1)),target=items.find(x=>x.i===c.i&&x.body.includes('id="'+id+'"'));if(!target)return toast('Раздел доступен в PDF курса')
   if(target!==c){location.hash='read/'+target.id;addEventListener('hashchange',()=>document.getElementById(id)?.scrollIntoView(),{once:true})}else document.getElementById(id)?.scrollIntoView()})
   window.scrollTo(0,S.pos[c.id]||0)
   document.fonts.ready.then(()=>{if(reading===c.id)window.scrollTo(0,S.pos[c.id]||0)})
 }
}
function search(){
 popup('Поиск по учебникам','<input id="find" placeholder="Курс, глава или термин" aria-label="Поиск"><div id="found"></div>')
 let input=$('#find')
 input.oninput=()=>{
 let q=input.value.trim().toLowerCase(),choices=items.filter(c=>(c.title+' '+c.b.name+' '+c.b.code).toLowerCase().includes(q))
 if(q.length>1)choices.push(...items.filter(c=>!choices.includes(c)&&(c.text??=c.body.replace(/<[^>]*>/g,' ').toLowerCase()).includes(q)))
 $('#found').innerHTML=choices.length?choices.slice(0,40).map(c=>link('read/'+c.id,`<small>${c.b.code} · ${c.kind}</small>${esc(c.title)}`,'hit')).join(''):'<p>Ничего не найдено</p>'
 };input.focus();input.oninput()
}
document.addEventListener('click',e=>{
 if(e.target.closest('dialog a'))modal.close()
 let b=e.target.closest('[data-a]');if(!b)return
 const [a,v]=b.dataset.a.split(':'),c=by(v),t=session
 switch(a){
 case 'close':modal.close();break
 case 'search':search();break
 case 'profile':profile();break
 case 'settings':settings();break
 case 'game':S.game=!S.game;save();if(!route)app.innerHTML=home();settings();break
 case 'export':{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download='Sabaq-'+date()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);break}
 case 'import':$('#import').click();break
 case 'target':popup('Цель недели','<p>Сколько дней в неделю планируешь заниматься?</p><div class="actions">'+[1,2,3,4,5,6,7].map(n=>action('goal:'+n,n,'btn '+(n===S.goal?'primary':''))).join('')+'</div>');break
 case 'goal':S.goal=+v;save();render();break
 case 'mark':S.marks[v]=!S.marks[v];save();if(route==='saved')render();else b.outerHTML=mark(c);toast(S.marks[v]?'В закладках':'Закладка удалена');break
 case 'notes':popup('Заметка к главе',`<textarea data-field="note" aria-label="Заметка" placeholder="Запиши главное…">${esc(S.notes[reading]||'')}</textarea><small>Сохраняется автоматически в «Закладках»</small>`);$('textarea').focus();break
 case 'toc':popup('В этой главе',[...document.querySelectorAll('article h1,article h2,article h3,.foot')].map((h,j)=>action('jump:'+j,h.classList.contains('foot')?'Завершение главы':esc(h.textContent),'hit')).join(''));break
 case 'jump':modal.close();document.querySelectorAll('article h1,article h2,article h3,.foot')[+v].scrollIntoView();break
 case 'fontsize':popup('Размер текста','<div class="actions">'+[16,18,20,22,24,26].map(n=>action('font:'+n,n,'btn '+(n===S.font?'primary':''))).join('')+'</div>');break
 case 'font':S.font=+v;save();$('article').style.fontSize=v+'px';modal.close();break
 case 'done':S.done[v]=!S.done[v];if(S.done[v])S.days[date()]=true;save();b.className='btn '+(S.done[v]?'success':'primary');b.innerHTML=ico('check')+(S.done[v]?'Пройдено':'Завершить главу');toast(S.done[v]?'Глава пройдена'+(S.game?' · +30 XP':''):'Отметка снята');break

 case 'subject':openBank(+v);break
 case 'clear':openBank(filter.course);break
 case 'mode':filter.exam=!!+v;filter.kind=+v?'test':'all';filter.page=0;updateBank();break
 case 'single':launch([ix.get(v)]);break
 case 'draw':draw({...filter});break
 case 'again':if(session.config)draw(session.config);break
 case 'move':if(t.finished)return;t.idx=+v;persistRun();render();break
 case 'select':if(t.finished)return;t.picks[t.idx]=+v;persistRun();app.innerHTML=quiz();break
 case 'mistakes':launch(t.set.filter((x,j)=>x.key!==t.picks[j]));break
 case 'submit':popup('Сдать работу?',`<p>Пропущено вопросов — ${t.set.length-t.picks.filter(x=>x!=null).length}. Пропуски считаются ошибками. После сдачи откроется разбор.</p><div class="actions">${action('finish','Сдать и проверить','btn primary')}${action('close','Вернуться','btn')}</div>`);break
 case 'finish':finishPaper();break
 case 'page':filter.page+=v==='next'?1:-1;catalog();$('.browseTitle').scrollIntoView();break
 case 'practice':openBank(+v);break
 case 'quiz':openBank(c.i,c.j);break
 case 'errors':launch(qs.filter(q=>S.scores[q.id]===0));break
 case 'quick':launch(randomize(B.map((b,i)=>sample(qs.filter(q=>q.c.i===i&&q.opts.length),1,S.recent||[])[0])));break
 case 'retry':launch(t.set,t.config);break
 case 'answer':t.chosen=+v;score(+v===t.set[t.idx].key);break
 case 'reveal':t.reveal=true;persistRun();app.innerHTML=quiz();$('.feedback').scrollIntoView({block:'nearest'});break
 case 'self':score(!!+v);break
 case 'next':t.idx++;t.result=null;t.reveal=false;t.chosen=null;persistRun();render();break
 }
})
document.oninput=e=>{
 if(e.target.id==="banksearch"){filter.search=e.target.value;filter.page=0;catalog();return}
 let f=e.target.dataset.field
 if(f==='note'){S.notes[reading]=e.target.value;$('.readerbar [data-a=notes]').classList.toggle('filled',!!e.target.value);save()}
 if(f==='answer'){S.answers[session.set[session.idx].id]=e.target.value;save()}
}
modal.onclick=e=>{if(e.target===modal&&!modal.matches(":hover"))modal.close()}
let scrollTimer
addEventListener('scroll',()=>{if(!reading)return
 S.pos[reading]=scrollY;$('#line').style.width=100*scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+'%'
 clearTimeout(scrollTimer);scrollTimer=setTimeout(save,160)
},{passive:true})
addEventListener('pagehide',save)
history.scrollRestoration='manual'
addEventListener('hashchange',render)
render()
