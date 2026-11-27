// Circuit Playground: educational ideal-wire model, not a SPICE solver.
export const COLS=7, ROWS=5;
export const PARTS={
  '3':{count:4,kind:'wire',name:'Connector',ru:'Соединитель',color:'#2457b3'},
  B3B:{count:1,kind:'battery',name:'Battery 4.5 V',ru:'Батарейки 4,5 В',color:'#65788c'},
  S1:{count:1,kind:'switch',name:'Slide switch',ru:'Переключатель',color:'#117957'},
  S2:{count:1,kind:'button',name:'Press switch',ru:'Кнопка',color:'#117957'},
  D10:{count:1,kind:'led',name:'Red / yellow LED',ru:'Красный / жёлтый LED',color:'#e6a632'},
  M7:{count:1,kind:'motor',name:'Light motor',ru:'Мотор с подсветкой',color:'#8496ac'}
};
export const makePart=(id,type,x,y,r=0,l=1,on=false)=>({id,type,x,y,r,l,on});
export function rotate(x,y,r){return [[x,y],[-y,x],[-x,-y],[y,-x]][r];}
export function point(p,x,y){const [a,b]=rotate(x,y,p.r);return [p.x+a,p.y+b];}
export const key=([x,y])=>x+','+y;
export const contacts=p=>(p.type==='3'?[0,1,2]:[0,2]).map(x=>point(p,x,0));
export function footprint(p){
 const a=[point(p,0,0),point(p,1,0),point(p,2,0)];
 if(p.type==='B3B')for(let x=0;x<=2;x++)for(let y=-2;y<0;y++)a.push(point(p,x,y));
 return a;
}
export function validPart(p){
 return p && typeof p.id==='string' && /^[a-zA-Z0-9_-]{1,64}$/.test(p.id) && Object.hasOwn(PARTS,p.type)
 && Number.isInteger(p.x)&&Number.isInteger(p.y)&&Number.isInteger(p.r)&&p.r>=0&&p.r<4
 && Number.isInteger(p.l)&&p.l>=1&&p.l<=3&&typeof p.on==='boolean' &&
 footprint(p).every(([x,y])=>x>=0&&x<COLS&&y>=0&&y<ROWS);
}
export function canPlace(parts,p){
 if(!validPart(p))return false;
 const other=parts.filter(q=>q.id!==p.id);
 if(other.filter(q=>q.type===p.type).length>=PARTS[p.type].count)return false;
 const cells=new Set(footprint(p).map(key));
 return !other.some(q=>footprint(q).some(c=>cells.has(key(c))) &&
 (q.l===p.l || (q.type==='B3B' && footprint(q).slice(3).some(c=>cells.has(key(c)))) ||
 (p.type==='B3B' && footprint(p).slice(3).some(c=>footprint(q).map(key).includes(key(c))))));
}
export function validBoard(parts){
 return Array.isArray(parts)&&parts.length<=9&&new Set(parts.map(p=>p?.id)).size===parts.length&&
 parts.every(validPart)&&parts.every(p=>canPlace(parts,p));
}
export function simulate(parts){
 const parent=new Map();
 const root=x=>{if(!parent.has(x))parent.set(x,x);if(parent.get(x)!==x)parent.set(x,root(parent.get(x)));return parent.get(x);};
 const join=(a,b)=>parent.set(root(a),root(b));
 for(const p of parts){
  const c=contacts(p).map(key);
  if(p.type==='3'||(['S1','S2'].includes(p.type)&&p.on))for(const t of c.slice(1))join(c[0],t);
 }
 const battery=parts.find(p=>p.type==='B3B');
 if(!battery)return {status:'no-power',active:{},reversed:[],unsupported:[]};
 const [positive,negative]=contacts(battery).map(c=>root(key(c)));
 if(positive===negative)return {status:'short',active:{},reversed:[],unsupported:[]};
 const active={},reversed=[],unsupported=[];
 const loads=parts.filter(p=>['D10','M7'].includes(p.type));
 for(const p of loads){
  const [a,b]=contacts(p).map(c=>root(key(c)));
  if(a===positive&&b===negative)active[p.id]=p.type==='D10'?'yellow':'motor';
  else if(a===negative&&b===positive){
   if(p.type==='D10')active[p.id]='red';else reversed.push(p.id);
  }else if(a!==b)unsupported.push(p.id);
 }
 return {status:Object.keys(active).length?'active':reversed.length?'reverse':'open',active,reversed,unsupported};
}
const base=(load,r,sw)=>[
 makePart('wire','3',0,1,1,1),makePart('battery','B3B',2,1,1,1),
 makePart('load',load,r===2?2:0,1,r,2),makePart('switch',sw,0,3,0,2)
];
export const LESSONS=[
 {id:'fan',name:'Light-up fan',ru:'Светящийся вентилятор',concept:'A closed circuit turns electrical energy into motion and light.',conceptRu:'Замкнутая цепь превращает электрическую энергию в движение и свет.',parts:base('M7',2,'S1'),expected:'motor'},
 {id:'yellow',name:'Yellow light',ru:'Жёлтый свет',concept:'The direction of current determines the LED color.',conceptRu:'Направление тока определяет цвет светодиода.',parts:base('D10',2,'S1'),expected:'yellow'},
 {id:'red',name:'Red light',ru:'Красный свет',concept:'Reverse D10 to change its color.',conceptRu:'Поверни D10 на 180° — цвет изменится.',parts:base('D10',0,'S1'),expected:'red'},
 {id:'press',name:'Secret button',ru:'Секретная кнопка',concept:'A push switch closes the circuit only when pressed.',conceptRu:'Кнопка замыкает цепь только при нажатии.',parts:base('D10',2,'S2'),expected:'yellow'}
];
