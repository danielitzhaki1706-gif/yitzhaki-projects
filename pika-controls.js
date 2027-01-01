// The exterior has independent camera presets. There are no floor plans in this model.
window.scenes.pika=({win,doc,listen,refresh,option})=>{
  const views=[
    ['pair','שני המגדלים'],
    ['pair:detail','מבט מצפון'],
    ['east','המגדל המזרחי'],
    ['east:detail','הטרסות במזרח'],
    ['east:entry','הכניסה ממזרח'],
    ['west','המגדל המערבי'],
    ['west:detail','הטרסות במערב'],
    ['west:entry','הכניסה ממערב'],
    ['street','רחוב הרצל'],
    ['street:detail','חזית המסחר'],
    ['plan','מבט מלמעלה']
  ];
  let mode='building',current=0,last=1,warm=false,shadows=true,solo=true;
  function choose(index){
    const model=win.exterior;
    const [next,detail]=views[index][0].split(':');
    const previous=views[current][0];
    const motion=!detail&&!previous.includes(':')&&previous!==next;
    current=index;
    model.setView(next,motion,mode==='views');
    if(detail==='detail')model.setDetail(true);
    if(detail==='entry')model.setEntry(true);
    doc.body.dataset.view=views[index][0];
    const action=next==='plan'?'הזזה':'סיבוב';
    for(const [key,dir] of [['left','שמאלה'],['right','ימינה']]){
      const control=document.querySelector('[data-move="'+key+'"]');
      control.title=action+' '+dir;
      control.setAttribute('aria-label',control.title);
    }
  }
  function select(next){
    if(mode==='views')last=current;
    mode=next;
    choose(next==='building'?0:last);
  }
  function move(key){
    const model=win.exterior;
    if(key==='plus'||key==='minus')model.zoom(key==='plus'?.8:1.25);
    else model.turn('Arrow'+key[0].toUpperCase()+key.slice(1));
  }
  function keys(e){
    if(!win.exterior||e.defaultPrevented||e.altKey||e.metaKey||e.ctrlKey||
       e.target.closest('select,button,input,a')||document.querySelector('dialog[open]'))return;
    const dir={ArrowRight:'right',ArrowLeft:'left',ArrowDown:'down',ArrowUp:'up','+':'plus','=':'plus','-':'minus'}[e.key];
    if(dir)move(dir);
    else if(e.key==='Home'){select('building');refresh()}
    else return;
    e.preventDefault();
  }
  listen(win,'keydown',keys);
  listen(window,'keydown',keys);
  listen(win,'error',()=>{doc.body.dataset.model='error';refresh()});
  const choices=views.map(([value,label])=>option(value,label));
  return ()=>{
    const model=win.exterior,status=doc.body.dataset.model;
    if(status!=='ready')return {ready:false,error:status==='error',mode};
    const controls=mode==='building'?[]:[
      {id:'view',label:'נקודת מבט',value:views[current][0],options:choices,
       run:key=>choose(views.findIndex(([value])=>value===key))},
      {id:'next-view',label:'המבט הבא',icon:'left',run:()=>choose((current+1)%views.length)}
    ];
    const tools=[
      {id:'warm',label:'אור אחר הצוהריים',active:warm,run:()=>model.light(warm=!warm)},
      {id:'shadows',label:'צללים',active:shadows,run:()=>model.shadows(shadows=!shadows)}
    ];
    if(/^(east|west)/.test(views[current][0])){
      tools.push({id:'solo',label:'מגדל אחד בלבד',active:solo,run:()=>model.solo(solo=!solo)});
    }
    const plan=views[current][0]==='plan';
    if(!plan)tools.push({id:'north',label:'יישור לצפון',run:model.north});
    const interaction=plan?'גררו להזזת המבט.':'גררו לסיבוב.';
    return {ready:true,mode,controls,tools,move,select,reset:()=>choose(current),
      hint:interaction+' לקירוב ולהרחקה השתמשו בגלגלת או בצביטה. המעטפת, הסביבה והתאורה להמחשה.'};
  };
};
