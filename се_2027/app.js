import { tasks } from './tasks.js';

const key = 'alhimikum-ct-ce-advent-v1';
const $ = id => document.getElementById(id);
const fallback = {};
const revision = { 7: 2, 8: 2, 9: 2, 11: 3, 12: 2, 13: 2, 14: 2, 17: 3, 19: 2, 24: 2 };
function read() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch { return fallback; }
}
let records = read();
let current = 0;
let stage = 0;
let reviewing = false;
let values = [];
let picked = new Map();
let dose = 0;
let feedback;
let pending;

function save() {
  try { localStorage.setItem(key,JSON.stringify(records)); } catch {}
}
function el(tag, classes = '', text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text !== undefined) node.textContent = text;
  return node;
}
function button(label, classes, action) {
  const node = el('button',classes,label);
  node.type = 'button';
  node.addEventListener('click',action);
  return node;
}
function link(label, classes, href) {
  const node = el('a',classes,label);
  node.href = href;
  return node;
}
function activeTask() { return tasks[current-1]; }
function solved(task) { return records[task.id]?.done === true; }
function lantern() {
  const node = el('span','lantern');
  node.setAttribute('aria-hidden','true');
  return node;
}
function progress() {
  const count = tasks.filter(solved).length;
  $('progress').value = count;
  $('progress-label').textContent = 'Зажжено ' + count + ' из ' + tasks.length;
  $('complete').hidden = count !== tasks.length;
  $('windows').replaceChildren(...tasks.map((day,i)=>{
    const nr = i+1;
    const lit = solved(day);
    const tile = link('', 'window' + (lit ? ' window-done' : ''), '#day-'+nr);
    const top = el('span','window-top');
    top.append(el('span','window-date',String(nr).padStart(2,'0')),lantern());
    tile.append(top,el('span','window-name',day.room));
    tile.setAttribute('aria-label',nr+' декабря. '+day.room+(lit?'. Огонёк зажжён':''));
    return tile;
  }));
}
function fresh(n) {
  const step = activeTask().steps[n];
  return step.fields.map(field=>{
    if (field.type === 'board') return field.cards.map(()=>-1);
    if (field.type === 'multi' || field.type === 'order') return [];
    return '';
  });
}
function setStage(n, previous) {
  stage = n;
  const defaults = fresh(n);
  values = defaults.map((initial,i)=>{
    const value = previous?.[i];
    if (Array.isArray(initial)) {
      return Array.isArray(value) && value.every(Number.isInteger) && (!initial.length || value.length===initial.length)
        ? [...value] : initial;
    }
    return typeof value === 'string' ? value : initial;
  });
  picked = new Map();
  dose = 0;
  render(true);
}
function route() {
  const match = /^#day-(\d+)$/.exec(location.hash);
  const number = match ? Number(match[1]) : 0;
  current = Number.isInteger(number) && number >= 1 && number <= tasks.length ? number : 0;
  document.body.classList.toggle('inside',Boolean(current));
  $('hero').hidden = Boolean(current);
  $('calendar').hidden = Boolean(current);
  $('activity').hidden = !current;
  progress();
  if (!current) {
    $('activity').replaceChildren();
    document.title = 'Зимняя лаборатория · Адвент ЦТ/ЦЭ';
    window.scrollTo(0,0);
    return;
  }
  const task = activeTask();
  reviewing = solved(task);
  if (reviewing) {
    summary(true);
    return;
  }
  const saved = records[task.id];
  const last = saved?.stage;
  const valid = (saved?.revision ?? 1) === (revision[task.id] ?? 1) &&
    Number.isInteger(last) && last >= 0 && last < task.steps.length;
  setStage(valid ? last : 0,valid ? saved.values : null);
}
function shell(focus, stageText = '') {
  const task = activeTask();
  const host = $('activity');
  const bar = el('nav','task-nav');
  bar.setAttribute('aria-label','Навигация по адвенту');
  bar.append(link('К календарю','secondary','#'));
  const sides = el('div','day-nav');
  if (current > 1) sides.append(link('День '+(current-1),'quiet','#day-'+(current-1)));
  if (current < tasks.length) sides.append(link('День '+(current+1),'quiet','#day-'+(current+1)));
  bar.append(sides);
  const article = el('article','task'+(solved(task)?' task-lit':''));
  const meta = el('div','task-meta');
  meta.append(lantern(),el('span','date-label',current+' декабря'));
  if (stageText) meta.append(el('span','round-label',stageText));
  const title = el('h1','task-title',task.room);
  title.tabIndex = -1;
  const heading = el('header','task-heading');
  const lights = el('div','room-garland');
  lights.setAttribute('aria-hidden','true');
  for (let i=0;i<4;i++) lights.append(el('span'));
  const frost = el('span','room-frost','❄');
  frost.setAttribute('aria-hidden','true');
  heading.append(lights,frost,meta,title);
  article.append(heading);
  host.replaceChildren(bar,article);
  document.title = task.room+' · Зимняя лаборатория';
  if (focus) {
    window.scrollTo(0,0);
    title.focus({preventScroll:true});
  }
  return article;
}
function examCharge() {
  const panel = el('div','exam-charge');
  const output = el('div','charge-output');
  const status = el('span','charge-status');
  status.setAttribute('role','status');

  const start = button('Заряд на 100 баллов на ЦТ','primary',()=>{
    const scene = el('div','charge-scene');
    scene.setAttribute('aria-hidden','true');
    const dial = el('div','charge-dial');
    dial.append(el('strong','charge-score','100'),el('span','charge-unit','баллов'));
    const sparks = el('div','charge-sparks');
    for (let i=0;i<18;i++) {
      const spark = el('span','charge-spark',i%3===0?'✦':'·');
      const angle = i*Math.PI/9;
      const distance = 79+(i%4)*15;
      spark.style.setProperty('--spark-x',Math.round(Math.cos(angle)*distance)+'px');
      spark.style.setProperty('--spark-y',Math.round(Math.sin(angle)*distance*.63)+'px');
      spark.style.setProperty('--spark-delay',(i%5)*30+'ms');
      sparks.append(spark);
    }
    const meter = el('div','charge-meter');
    meter.append(el('span'));
    scene.append(dial,sparks,meter);
    output.replaceChildren(scene);
    status.textContent = 'Удачи на экзамене!';
    start.textContent = 'Зарядиться ещё раз';
  });

  panel.append(start,output,status);
  return panel;
}
function greeting() {
  const panel = el('section','complete');
  panel.append(
    el('h2','','С наступающим Новым годом!'),
    el('p','','Все 24 огонька зажжены. Зимняя лаборатория сияет!'),
    el('p','','Хороших каникул! Пусть в новом году обязательно осуществится всё задуманное.'),
    examCharge(),
  );
  return panel;
}
function summary(focus = true) {
  const task = activeTask();
  const article = shell(focus,'Огонёк зажжён');
  if (tasks.every(solved)) article.append(greeting());
  const explanation = el('div','explanation');
  task.solution.forEach((paragraph,i)=>explanation.append(el('p',i===0?'solution-key':'',paragraph)));
  const observed = task.steps.at(-1).scene;
  if (observed?.type === 'prediction') article.append(predictionRack(observed,true));
  article.append(el('h2','explanation-title','Разбор'),explanation);
  if (task.id === 10) article.append(tubesScene([['metal','Стакан В · прирост массы 15,1 г']]));
  if (task.id === 13) article.append(scale(true));
  if (task.id === 16) {
    const sketches = el('div','sketches');
    [1,3].forEach(i=>{
      const figure = el('figure','sketch');
      figure.append(apparatus(i),el('figcaption','',i===1?'Вытеснение воды':'Вытеснение воздуха'));
      sketches.append(figure);
    });
    article.append(sketches);
  }
  const actions = el('div','actions');
  if (current < tasks.length) actions.append(link('Следующее окно','primary','#day-'+(current+1)));
  else actions.append(link('К календарю','primary','#'));
  actions.append(button('Решить ещё раз','secondary',()=>{
    reviewing = true;
    setStage(0);
  }));
  article.append(actions);
}
function persist() {
  if (!reviewing) {
    const id = activeTask().id;
    records[id] = { stage, values, revision: revision[id] ?? 1 };
    save();
  }
}
function setValue(index,value) {
  values[index] = value;
  persist();
}
function render(focus = false) {
  const task = activeTask();
  const round = task.steps[stage];
  const article = shell(focus,task.steps.length > 1 ? 'Раунд '+(stage+1)+' из '+task.steps.length : '');
  article.append(el('p','prompt',round.text));
  if (task.id === 8 && stage === 1) {
    article.append(el('p','context','Мел: 12,5 г, 80 % CaCO₃. Раствор HCl: 36,5 г, 15 % хлороводорода. Примеси с кислотой не реагируют.'));
  }
  const showScene = round.scene && !['equation','synthesis'].includes(round.scene.type);
  const sceneNode = showScene ? scene(round.scene) : null;
  if (sceneNode) article.append(sceneNode);
  const form = el('form',round.scene?.type === 'bench' ? 'task-form bench-form' : 'task-form');
  form.noValidate = true;
  if (round.scene?.type === 'equation') {
    const equation = el('div','equation');
    round.fields.forEach((field,i)=>{
      if (i) equation.append(el('span','operator',i===3?'→':'+'));
      equation.append(fieldNode(field,i));
    });
    form.append(equation);
  } else if (round.scene?.type === 'synthesis') {
    form.append(synthesis(round));
  } else {
    round.fields.forEach((field,i)=>form.append(fieldNode(field,i)));
  }
  const actions = el('div','actions');
  const check = el('button','primary',round.scene?.type === 'prediction' ? 'Проверить прогноз' : 'Проверить');
  check.type = 'submit';
  actions.append(check);
  const detail = el('details','hint');
  detail.append(el('summary','','Подсказка'),el('p','',task.hint));
  feedback = el('div','feedback');
  feedback.tabIndex = -1;
  feedback.setAttribute('role','status');
  pending = false;
  form.append(actions,feedback,detail);
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if (pending) return;
    if (round.scene?.type === 'dose' && dose < 2) {
      showFeedback('Сначала выполни оба шага опыта.');
      return;
    }
    if (round.scene?.type === 'pipette' && dose === 0) {
      showFeedback('Сначала добавь реагент и посмотри на пробирки.');
      return;
    }
    const incorrect = round.fields.findIndex((field,i)=>!correct(field,values[i]));
    if (incorrect >= 0) {
      const field = round.fields[incorrect];
      const message = field.type === 'number' && String(values[incorrect]).trim() === ''
        ? (field.places ? 'Впиши число с точностью до десятых.' : 'Впиши целое число в поле ответа.')
        : 'Пока не сошлось. Проверь ответы или открой подсказку.';
      showFeedback(message);
      return;
    }
    if (stage+1 < task.steps.length) {
      pending = true;
      if (round.scene?.type === 'prediction') sceneNode.replaceWith(predictionRack(round.scene,true));
      showFeedback('Верно!',true);
      const next = button('Следующий раунд','primary',()=>{
        setStage(stage+1);
        persist();
      });
      check.replaceWith(next);
      next.focus();
    } else {
      records[task.id] = {done:true};
      save();
      progress();
      summary(true);
    }
  });
  article.append(form);
}
function showFeedback(message, success = false) {
  feedback.textContent = message;
  feedback.className = 'feedback '+(success ? 'feedback-good' : 'feedback-retry');
  if (!success) feedback.focus({preventScroll:true});
}

export function correct(field,value) {
  switch (field.type) {
    case 'number': {
      const normalized = String(value).trim().replace(/\s/g,'');
      const pattern = field.places ? /^\d+(?:[.,]\d)?$/ : /^\d+$/;
      return pattern.test(normalized) && Number(normalized.replace(',','.'))===field.answer;
    }
    case 'select':
      return value !== '' && Number(value)===field.answer;
    case 'multi':
      return value.length===field.answers.length && field.answers.every(i=>value.includes(i));
    default:
      return value.length===field.answers.length && field.answers.every((x,i)=>value[i]===x);
  }
}
function fieldNode(field,index) {
  if (field.type === 'number' || field.type === 'select') {
    const row = el('label','field '+field.type);
    const caption = el('span','field-label',field.label);
    row.append(caption);
    if (field.type === 'select') {
      const select = el('select');
      const placeholder = el('option','','Выбери');
      placeholder.disabled = true;
      placeholder.value = '';
      select.append(placeholder);
      field.options.forEach((option,i)=>{
        const item = el('option','',option);
        item.value = i;
        select.append(item);
      });
      select.value = values[index];
      select.addEventListener('change',()=>setValue(index,select.value));
      row.append(select);
    } else {
      const control = el('span','number-control');
      const input = el('input');
      input.type = 'text';
      input.inputMode = field.places ? 'decimal' : 'numeric';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = values[index];
      input.addEventListener('input',()=>setValue(index,input.value));
      control.append(input);
      if (field.unit) control.append(el('span','unit',field.unit));
      row.append(control);
    }
    return row;
  }
  if (field.type === 'multi') {
    const box = el('div','choices '+(field.design || ''));
    field.options.forEach((item,i)=>{
      const label = el('label','choice');
      const check = el('input');
      check.type = 'checkbox';
      check.checked = values[index].includes(i);
      check.addEventListener('change',()=>{
        const selected = values[index].filter(j=>j!==i);
        if (check.checked) selected.push(i);
        setValue(index,selected);
      });
      label.append(check);
      if (field.design === 'apparatus') {
        check.setAttribute('aria-label','Схема '+(i+1)+'. '+item);
        label.append(el('span','choice-text','Схема '+(i+1)),apparatus(i));
        box.append(label);
        return;
      }
      if (field.design === 'flakes') {
        const flake = el('span','choice-flake','❄');
        flake.setAttribute('aria-hidden','true');
        label.append(flake);
      }
      label.append(el('span','choice-text',(field.design === 'flakes' && activeTask().id === 9) ? (i+1)+'. '+item : item));
      box.append(label);
    });
    return box;
  }
  if (field.type === 'order') return sequence(field,index);
  return sorting(field,index);
}
function sequence(field,index) {
  const root = el('div','sequence');
  function draw(focusId) {
    const row = el('div','sequence-slots');
    for (let n=0;n<field.cards.length;n++) {
      const token = values[index][n];
      const slot = button(token===undefined ? String(n+1) : field.cards[token],'sequence-slot',()=>{
        if (token===undefined) return;
        setValue(index,values[index].filter(i=>i!==token));
        draw('pool-'+token);
      });
      slot.dataset.focusId = 'slot-'+n;
      slot.disabled = token===undefined;
      if (token!==undefined) slot.setAttribute('aria-label','Убрать '+field.cards[token]+' с позиции '+(n+1));
      row.append(slot);
    }
    const pool = el('div','token-pool');
    field.cards.forEach((card,i)=>{
      const choice = button(card,'token',()=>{
        setValue(index,[...values[index],i]);
        draw('slot-'+(values[index].length-1));
      });
      choice.dataset.focusId = 'pool-'+i;
      choice.disabled = values[index].includes(i);
      pool.append(choice);
    });
    root.replaceChildren(el('p','instruction','Нажимай на карточки в нужном порядке. Чтобы убрать карточку, нажми на неё в ряду.'),row,pool);
    restoreFocus(root,focusId);
  }
  draw();
  return root;
}
function restoreFocus(root,id) {
  if (id) root.querySelector('[data-focus-id="'+id+'"]')?.focus({preventScroll:true});
}
function sorting(field,index) {
  const root = el('div','sorting '+field.design);
  function assign(card,group) {
    if (!Number.isInteger(card) || card<0 || card>=field.cards.length) return;
    const next = [...values[index]];
    if (field.single && group>=0) {
      const previous = next.indexOf(group);
      if (previous>=0) next[previous] = -1;
    }
    next[card] = group;
    setValue(index,next);
    picked.delete(index);
    draw(group>=0?'group-'+group:'card-'+card);
  }
  function dropTarget(node,group) {
    node.addEventListener('dragover',event=>event.preventDefault());
    node.addEventListener('drop',event=>{
      event.preventDefault();
      const raw = event.dataTransfer?.getData('application/x-advent-token') || '';
      const [fieldIndex,card] = raw.split(':');
      if (fieldIndex===String(index) && card!==undefined) assign(Number(card),group);
    });
  }
  function token(card) {
    const choice = button(field.cards[card],'token',()=>{
      if (picked.get(index)===card) picked.delete(index);
      else picked.set(index,card);
      draw('card-'+card);
    });
    choice.dataset.focusId = 'card-'+card;
    choice.draggable = true;
    choice.setAttribute('aria-pressed',String(picked.get(index)===card));
    choice.addEventListener('dragstart',event=>{
      event.dataTransfer.setData('application/x-advent-token',index+':'+card);
      event.dataTransfer.effectAllowed = 'move';
    });
    return choice;
  }
  function draw(focusId) {
    const pool = el('div','token-pool');
    field.cards.forEach((_,i)=>{if(values[index][i]===-1)pool.append(token(i));});
    const back = button('Вернуть выбранную карточку','quiet',()=>{
      if (picked.has(index)) assign(picked.get(index),-1);
    });
    back.disabled = !picked.has(index) || values[index][picked.get(index)]===-1;
    pool.append(back);
    dropTarget(pool,-1);
    const groups = el('div','sorting-groups');
    field.groups.forEach((name,group)=>{
      const bin = el('div','sorting-group');
      const heading = button(name,'group-label',()=>{
        if (picked.has(index)) assign(picked.get(index),group);
      });
      heading.dataset.focusId = 'group-'+group;
      bin.append(heading);
      const filled = el('div','group-tokens');
      values[index].forEach((value,i)=>{if(value===group)filled.append(token(i));});
      bin.append(filled);
      dropTarget(bin,group);
      groups.append(bin);
    });
    const instruction = {
      'reaction-match':'Выбери формулу и нажми на уравнение. Карточку также можно перетащить.',
      equilibrium:'Выбери команду и нажми на нужную колонку. Карточку также можно перетащить.',
    }[field.design] || 'Выбери карточку, затем нажми на название группы. Карточку также можно перетащить.';
    root.replaceChildren(el('p','instruction',instruction),pool,groups);
    restoreFocus(root,focusId);
  }
  draw();
  return root;
}

function tube(effect,label) {
  const figure = el('div','tube-figure');
  const glass = el('span','tube '+effect);
  glass.setAttribute('aria-hidden','true');
  glass.append(el('i','liquid'),el('i','effect'),el('i','bubble'),el('i','bubble second'),el('i','bubble third'));
  figure.append(glass,el('span','tube-caption',label));
  return figure;
}
function tubesScene(data) {
  const result = el('div','lab tubes');
  data.forEach(([effect,label])=>result.append(tube(effect,label)));
  return result;
}
function predictionRack(config, observed = false) {
  const box = el('section','prediction-rack');
  const label = observed ? 'Наблюдения' : 'Штатив с пробирками';
  box.setAttribute('aria-label',label);
  box.append(el('h2','scene-label',label));
  const names = ['А','Б','В'];
  const samples = config.tubes.map(([effect,caption],i)=>[
    observed ? effect : 'clear',
    observed ? names[i]+' · '+caption : 'Пробирка '+names[i],
  ]);
  box.append(tubesScene(samples));
  return box;
}
function synthesis(round) {
  const route = el('div','synthesis');
  round.fields.forEach((field,i)=>{
    const line = el('div','synthesis-line');
    const before = el('span','synthesis-station',round.scene.stations[i]);
    const after = el('span','synthesis-station',round.scene.stations[i+1]);
    before.setAttribute('aria-hidden','true');
    after.setAttribute('aria-hidden','true');
    const reagent = fieldNode(field,i);
    const arrow = el('span','synthesis-arrow','⟶');
    arrow.setAttribute('aria-hidden','true');
    reagent.append(arrow);
    line.append(before,reagent,after);
    route.append(line);
  });
  return route;
}
function apparatus(i) {
  const image = el('img','apparatus-diagram');
  image.alt = '';
  image.width = 325;
  image.height = 192;
  image.src = './hydrogen-'+(i+1)+'.svg';
  return image;
}
function scale(level) {
  const stage = el('figure','lab scale-stage '+(level?'level':'tilted'));
  const drawing = el('div','scale');
  drawing.setAttribute('aria-hidden','true');
  const beam = el('span','beam');
  beam.append(el('i','pan left'),el('i','pan right'));
  drawing.append(el('i','scale-pivot'),beam);
  stage.append(drawing,el('figcaption','',level?'Равновесие при 14,84 г Na₂CO₃':'После добавления CaCO₃'));
  return stage;
}
function scene(config) {
  const box = el('div','lab scene-'+config.type);
  switch (config.type) {
    case 'formula':
      return el('p','lab formula',config.text);
    case 'scale':
      return scale(false);
    case 'tubes':
      return tubesScene(config.tubes);
    case 'gas': {
      for (const [label,formula] of [['Исходная смесь','10 дм³ CO и CO₂'],['Подали','6 дм³ O₂'],['Осталось','2 дм³ O₂']]) {
        const card = el('div','gas-card');
        card.append(el('span','gas-label',label),el('strong','',formula));
        box.append(card);
      }
      break;
    }
    case 'journal':
      ['При добавлении известковой воды последовательно получают соли А, Б и В. Массовая доля водорода в соли А больше, чем в соли Б.',
       'Соль А реагирует с избытком раствора NaOH. Среди продуктов две средние соли — В и Г.',
       'Раствор соли Г с AgNO₃ даёт жёлтый осадок Д.'].forEach((clue,i)=>{
        const entry = el('details','journal-entry');
        entry.open = true;
        entry.append(el('summary','','Запись '+(i+1)),el('p','',clue));
        box.append(entry);
      });
      box.append(el('p','instruction','Подбери молярные массы в г/моль.'));
      break;
    case 'bench': {
      box.append(el('h2','scene-label','На рабочем столе'));
      const shelf = el('ul','reagent-shelf');
      config.supplies.forEach(supply=>shelf.append(el('li','',supply)));
      box.append(shelf);
      break;
    }
    case 'prediction':
      return predictionRack(config);
    case 'reactor': {
      const vessel = el('span','reactor-vessel');
      vessel.setAttribute('aria-hidden','true');
      const display = el('div','reactor-display');
      display.append(el('span','scene-label','Равновесие в реакторе'),el('strong','',config.text));
      box.append(vessel,display);
      break;
    }
    case 'flame': {
      const view = el('figure','flame-demo '+(config.playing?'flame-playing':''));
      const drawing = el('div','flame-sketch');
      drawing.setAttribute('aria-hidden','true');
      drawing.append(el('i','splint'),el('i','flame'),el('i','smoke'),tube('gas','Смесь реагентов'));
      view.append(drawing,el('figcaption','',config.playing?'Лучинка над пробиркой гаснет.':'Горящая лучинка над пробиркой'));
      box.append(view);
      break;
    }
    case 'dose':
    case 'pipette': {
      const sample = el('div','experiment-output');
      sample.setAttribute('aria-live','polite');
      box.append(sample);
      const run = button('','secondary',()=>{
        dose += 1;
        draw();
        if (run.disabled) sample.focus({preventScroll:true});
      });
      sample.tabIndex = -1;
      box.append(run);
      function draw() {
        if (config.type==='dose') {
          sample.replaceChildren(tubesScene([dose===0?['clear','Прозрачный раствор']:dose===1?['white gas','Появилась белая взвесь']:['gas','Раствор снова прозрачный']]));
          run.textContent = ['Подать немного CO₂','Подать CO₂ в избытке','Опыт завершён'][dose];
          run.disabled = dose>=2;
        } else {
          sample.replaceChildren(tubesScene(dose?config.tubes:[['clear','Пробирка слева'],['clear','Пробирка справа']]));
          run.textContent = dose?'Реагент добавлен':'Добавить реагент · '+config.reactant;
          run.disabled = dose>=1;
        }
      }
      draw();
      break;
    }
  }
  return box;
}

$('reset').addEventListener('click',()=>$('reset-dialog').showModal());
$('reset-dialog').addEventListener('close',()=>{
  if ($('reset-dialog').returnValue !== 'reset') return;
  records = {};
  save();
  progress();
});
$('complete').append(greeting());
window.addEventListener('hashchange',route);
window.addEventListener('storage',event=>{
  if (event.key === key || event.key === null) {
    records = read();
    if (!current) progress();
  }
});
route();
