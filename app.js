'use strict';
const $ = id => document.getElementById(id);
const fishParts=['鱼头','鱼身','鱼尾'];
const isFish=n=>n?.motif ? n.motif==='fish' : /^(?:左侧|右侧)?鱼纹(?:实例)?(?:\s*\d+)?$/u.test(n?.name??'');
const hasFishParts=children=>children.length===3&&fishParts.every(part=>children.some(child=>child.role===part));
const svg = $('surface');
const create = (tag, text) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
};
const uid = () => crypto.randomUUID?.() ?? Date.now().toString(36)+Math.random().toString(36).slice(2);
const storage = 'taowenpu.v1';
const node = (name,kind,parent,extra={}) => ({id:uid(),name,kind,parent,params:{},...extra});
function demo() {
  const canvas=create('canvas');
  canvas.width=900;canvas.height=660;
  const c=canvas.getContext('2d');
  const outline=new Path2D('M244 132 Q450 265 656 132 C616 217 630 247 698 304 C842 429 709 577 550 606 Q450 633 350 606 C191 577 58 429 202 304 C270 247 284 217 244 132 Z');
  c.fillStyle='#eee6d9';c.fillRect(0,0,900,660);
  c.save();c.clip(outline);
  const clay=c.createLinearGradient(140,200,760,560);
  clay.addColorStop(0,'#9b513c');clay.addColorStop(.48,'#db976e');clay.addColorStop(1,'#ab6047');
  c.fillStyle=clay;c.fillRect(0,0,900,660);
  c.strokeStyle='#402922';c.lineWidth=9;
  for(const y of [285,359,470,490]){c.beginPath();c.moveTo(140,y);c.lineTo(760,y);c.stroke();}
  function paint(pts,color){
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
    c.fillStyle=color;c.fill();c.strokeStyle='#422a22';c.lineWidth=3;c.stroke();
  }
  const triangle=[[265,350],[298,296],[331,350]];
  for(let i=0;i<5;i++){
    const x=76*i;
    paint(triangle.map(([a,b])=>[a+x,b]),'#f5bc8a');
    paint([[278+x,342],[298+x,309],[318+x,342]],'#913e2c');
  }
  const head=[[218,412],[236,394],[256,392],[258,439],[238,437]];
  const body=[[256,392],[296,386],[350,410],[350,422],[299,444],[258,439]];
  const tail=[[350,410],[382,391],[374,416],[382,441],[350,422]];
  const parts=[head,body,tail];
  const flip=pts=>pts.map(([x,y])=>[900-x,y+5]);
  for(const mirror of [false,true]){
    const transform=mirror?flip:pts=>pts;
    parts.forEach((pts,i)=>paint(transform(pts),['#52342b','#a34833','#743d2e'][i]));
    for(let i=0;i<5;i++){
      const [[x,y],[a,b]]=transform([[265+i*13,397],[275+i*13,432]]);
      c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle='#eab187';c.lineWidth=2;c.stroke();
    }
    const [[x,y]]=transform([[240,412]]);
    c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fillStyle='#f7ce9c';c.fill();
  }
  c.restore();c.strokeStyle='#663d31';c.lineWidth=3;c.stroke(outline);
  for(const [rx,ry,color] of [[211,43,'#c78360'],[176,30,'#744435']]){
    c.beginPath();c.ellipse(450,137,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill();c.stroke();
  }
  const root=node('彩陶器纹样示意','root',null);
  const part=node('器腹','part',root.id);
  const regions=[];
  const box=(x,y,a,b)=>[[x,y],[a,y],[a,b],[x,b]];
  const mark=(name,kind,parent,points,extra={})=>{
    const id=uid();
    regions.push({id,points});
    return node(name,kind,parent,{region:id,...extra});
  };
  const band=mark('完整复合纹样带','band',part.id,box(202,282,698,475));
  const row=node('几何三角纹','repeat',band.id,{params:{count:5,dx:76}});
  const first=mark('三角纹模板','unit',row.id,triangle);
  const copies=Array.from({length:4},(_,i)=>mark('三角纹 '+(i+2),'unit',row.id,triangle.map(([x,y])=>[x+76*(i+1),y]),{instance:i+1,template:first.region}));
  const fish=node('鱼纹','symmetry',band.id,{params:{cx:450,cy:416},adjustments:{1:{dy:5}}});
  const shape=[[218,412],[236,394],[296,386],[350,410],[382,391],[374,416],[382,441],[350,422],[299,444],[238,437]];
  const original=mark('左侧鱼纹','group',fish.id,shape,{motif:'fish'});
  const names=['鱼头','鱼身','鱼尾'];
  const components=parts.map((pts,i)=>mark(names[i],'unit',original.id,pts,{role:names[i],terminal:true}));
  const mirrored=mark('右侧鱼纹','group',fish.id,flip(shape),{instance:1,template:original.region,motif:'fish'});
  const mirroredParts=parts.map((pts,i)=>mark(names[i],'unit',mirrored.id,flip(pts),{template:components[i].region,role:names[i],terminal:true}));
  const snapshot=(n,points)=>({id:n.id,name:n.name,kind:n.kind,params:n.params,adjustments:n.adjustments,
    points:points??regions.find(r=>r.id===n.region).points});
  const triangleBand=snapshot(row,box(244,288,655,355));
  const fishBand=snapshot(fish,box(202,380,698,455));
  const step=(type,parent,children=[],note='')=>({type,parent,children,note});
  const steps=[
    step('whole',snapshot(band)),
    step('split',snapshot(band),[triangleBand,fishBand],'纹带分为上部几何三角纹和下部鱼纹。圈选贴合纹样，允许留出背景。'),
    step('split',triangleBand,[first,...copies].map(n=>snapshot(n)),'识别五个横向排列的三角纹。'),
    step('split',fishBand,[snapshot(original),snapshot(mirrored)],'识别两处镜像排列的鱼纹，右侧实例向下微调。'),
    step('split',snapshot(original),components.map(n=>snapshot(n)),'沿轮廓交界区分鱼头、鱼身和鱼尾。'),
    step('split',snapshot(mirrored),mirroredParts.map(n=>snapshot(n)))
  ];
  return {version:1,diagram:true,steps,name:root.name,type:'彩陶罐',part:'器腹',source:'内置绘制示意 · 三角纹与鱼纹',image:{src:canvas.toDataURL(),width:900,height:660},nodes:[root,part,band,row,first,...copies,fish,original,...components,mirrored,...mirroredParts],regions};
}
let data;
try { data=validate(JSON.parse(localStorage.getItem(storage))); } catch { data=demo(); }
const root = () => data.nodes.find(n=>n.parent===null);
const get = id => data.nodes.find(n=>n.id===id);
const region = id => data.regions.find(r=>r.id===id);
const initialSelection=()=>data.diagram ? data.nodes.find(n=>n.kind==='band')?.id??root().id : root().id
let fullTree=false;
let selected=initialSelection(), points=null, zoom=1, checked=new Set(), folded=new Set(), history=[], message='';
let metadata=false, previewIndex=1, redrawing=null, rectangle=false;
let image, thumbnails=new Map();
function refreshImage(){
  image=new Image(); thumbnails=new Map();
  image.onload=()=>{renderTree();if(replay!==null)renderWorkflow();}; image.src=data.image.src;
}
function save(){
  try { localStorage.setItem(storage,JSON.stringify(data)); message='已自动保存到当前浏览器。'; }
  catch { message='浏览器存储不可用或空间不足，请导出 JSON 保存。'; }
}
function change(update){
  history.push({data:structuredClone(data),selected});
  if(history.length>25) history.shift();
  update(); save(); render();
}
function choose(id,scroll=false,keepReplay=false){
  if(points!==null||workflow)return;
  if(!keepReplay)replay=null;
  selected=id; metadata=false; previewIndex=1;
  let current=get(id);
  while(current?.parent){ folded.delete(current.parent); current=get(current.parent); }
  render();
  if(scroll) $(activeView==='regions'?'regionsList':'tree').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
}
function svgElement(tag,attrs){
  const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [key,value] of Object.entries(attrs)) e.setAttribute(key,value);
  return e;
}
const serialize = pts => pts.map(p=>p.join(',')).join(' ');
function branchRegions(id,templateOnly=false){
  return descendants(data.nodes,id).map(get)
    .filter(n=>n.region && (!templateOnly || !n.instance && !n.template)).map(n=>region(n.region));
}
function renderSurface(){
  const {width,height,src}=data.image;
  const viewport=$('viewport');
  const fit=Math.min(viewport.clientWidth/width,viewport.clientHeight/height);
  svg.setAttribute('width',Math.max(1,width*fit*zoom));
  svg.setAttribute('height',Math.max(1,height*fit*zoom));
  svg.setAttribute('viewBox','0 0 '+width+' '+height);
  svg.style.margin='auto';
  svg.classList.toggle('drawing',points!==null);
  svg.replaceChildren(svgElement('image',{href:src,width,height}));
  const active=get(selected);
  const recorded=replay===null?null:data.steps?.[replay];
  const highlighted=new Set(active && active.kind!=='root' ? branchRegions(selected).map(r=>r.id):[]);
  const ordered=[...data.regions].sort((a,b)=>Number(highlighted.has(a.id))-Number(highlighted.has(b.id)) || area(b.points)-area(a.points));
  for(const r of $('hideRegions').checked?[]:ordered){
    const hot=!recorded && highlighted.has(r.id);
    const shape=svgElement('polygon',{points:serialize(r.points),fill:hot?'#4cd4cd19':'#fff4d000',stroke:hot?'#139d9b':'#f8daa780','stroke-width':hot?2.4:1});
    shape.addEventListener('click',event=>{
      if(points!==null)return;
      const owner=data.nodes.find(n=>n.region===r.id);
      if(owner){event.stopPropagation();choose(owner.id,true);}
    });
    svg.append(shape);
  }
  if(active&&!workflow&&!recorded&&!$('hideRegions').checked){
    const templates=branchRegions(active.id,true);
    const actual=data.nodes.filter(n=>n.parent===active.id && n.instance);
    for(const {i,polygons} of predict(active,templates)){
      polygons.forEach((polygon,index)=>{
        if(i!==previewIndex && actual.some(n=>n.instance===i && n.template===templates[index].id))return;
        svg.append(svgElement('polygon',{points:serialize(polygon),fill:'none',stroke:i===previewIndex?'#8b3b25':'#aa6952','stroke-width':2,'stroke-dasharray':'7 5','pointer-events':'none'}));
      });
    }
  }
  const overlays=recorded?[recorded.parent,...recorded.children]:
    workflow?[evidence(get(workflow.parent)),...workflow.children]:[];
  overlays.forEach((shape,i)=>svg.append(svgElement('polygon',{
    points:serialize(shape.points),fill:i?'#de9d4c38':'#41aaa512',
    stroke:i?'#b26025':'#127c7b','stroke-width':2,'pointer-events':'none'
  })));
  if(points?.length){
    svg.append(svgElement('polyline',{points:serialize(points),fill:'none',stroke:'#ffdc80','stroke-width':2,'vector-effect':'non-scaling-stroke','pointer-events':'none'}));
    points.forEach(([cx,cy])=>svg.append(svgElement('circle',{cx,cy,r:4/Math.max(fit*zoom,.01),fill:'#ffdc80','pointer-events':'none'})));
  }
}
function area(pts){
  return Math.abs(pts.reduce((sum,[x,y],i)=>{const [a,b]=pts[(i+1)%pts.length];return sum+x*b-y*a;},0))/2;
}
function thumbnail(n){
  if(!image?.complete || !image.naturalWidth)return;
  if(thumbnails.has(n.id))return thumbnails.get(n.id);
  const pts=branchRegions(n.id).flatMap(r=>r.points);
  const src=crop(pts);
  if(src)thumbnails.set(n.id,src);
  return src;
}
function crop(pts){
  if(!image?.complete||!image.naturalWidth||!pts.length)return;
  const x0=Math.max(0,pts.reduce((m,p)=>Math.min(m,p[0]),Infinity));
  const y0=Math.max(0,pts.reduce((m,p)=>Math.min(m,p[1]),Infinity));
  const x1=Math.min(data.image.width,pts.reduce((m,p)=>Math.max(m,p[0]),-Infinity));
  const y1=Math.min(data.image.height,pts.reduce((m,p)=>Math.max(m,p[1]),-Infinity));
  if(x1<=x0||y1<=y0)return;
  const canvas=create('canvas');canvas.width=72;canvas.height=54;
  canvas.getContext('2d').drawImage(image,x0,y0,x1-x0,y1-y0,0,0,72,54);
  return canvas.toDataURL();
}
function button(label,action){
  const b=create('button',label);b.onclick=action;return b;
}
function renderTree(){
  const band=data.diagram ? data.nodes.find(n=>n.kind==='band') : null;
  const compact=band && !fullTree;
  const treeRoot=compact?band:root();
  const childrenOf=n=>{
    const children=data.nodes.filter(c=>c.parent===n.id);
    if(!compact)return children;
    const visible=children.filter(c=>!c.instance);
    if(n.kind==='repeat' && visible.length===1 && visible[0].region && !data.nodes.some(c=>c.parent===visible[0].id))return [];
    if(n.kind==='symmetry' && visible.length===1 && visible[0].kind==='group'){
      const parts=data.nodes.filter(c=>c.parent===visible[0].id);
      if(parts.length)return parts;
    }
    return visible;
  };
  const contains=n=>n.id===selected||childrenOf(n).some(contains);
  if(compact && selected!==root().id && !contains(treeRoot)){
    fullTree=true;
    renderTree();
    return;
  }
  $('treeMode').hidden=!band;
  $('treeMode').textContent=fullTree?'简明结构':'完整层级';
  $('treeMode').setAttribute('aria-pressed',String(fullTree));
  function item(n){
    const li=create('li'), row=create('div');row.className='row';
    const controls=create('div');controls.className='controls';
    const children=childrenOf(n);
    if(children.length){
      const toggle=button(folded.has(n.id)?'＋':'－',()=>{
        folded.has(n.id)?folded.delete(n.id):folded.add(n.id);
        renderTree();
      });
      toggle.setAttribute('aria-label','展开或折叠 '+n.name);
      toggle.setAttribute('aria-expanded',String(!folded.has(n.id)));
      controls.append(toggle);
    }
    if(n.parent!==null){
      const box=create('input');box.type='checkbox';box.checked=checked.has(n.id);
      box.setAttribute('aria-label','勾选 '+n.name);
      box.onchange=()=>{
        box.checked?checked.add(n.id):checked.delete(n.id);
        $('groupTool').disabled=$('group').disabled=checked.size<2||points!==null||!!workflow;
      };
      controls.append(box);
    }
    const entry=button(n.name,()=>choose(n.id));entry.className='node';
    entry.setAttribute('aria-pressed',n.id===selected);
    const src=thumbnail(n);
    if(src){const img=create('img');img.alt='';img.src=src;entry.prepend(img);}
    const label=n.instance?'第 '+(n.instance+1)+' 组':
      n.kind==='symmetry'?'对称 ×2':
      n.kind==='repeat'?(n.params.mode==='环向'?'环向':(n.params.dy??0)===0?'横向':'')+'重复 ×'+(n.params.count??2):
      n.kind==='group'&&n.params.layout==='包含'?'嵌套':
      n.kind==='group'||n.kind==='gradient'?operators[n.kind][0]:n.terminal?'最小单元':'';
    for(const text of [label,Object.keys(n.adjustments??{}).length?'局部微调':''].filter(Boolean)){
      const mark=create('span',text);mark.className='badge';entry.append(mark);
    }
    row.append(entry,controls);li.append(row);
    if(children.length&&!folded.has(n.id)){
      const list=create('ul');children.forEach(c=>list.append(item(c)));li.append(list);
    }
    return li;
  }
  const list=create('ul');list.append(item(treeRoot));$('tree').replaceChildren(list);
}

function field(target,label,type,value,onchange,options){
  const wrapper=create('label',label);
  const input=create(type==='select'?'select':type==='textarea'?'textarea':'input');
  if(type==='select') for(const option of options){const o=create('option',Array.isArray(option)?option[1]:option);o.value=Array.isArray(option)?option[0]:option;input.append(o);}
  if(input.tagName==='INPUT')input.type=type;
  if(type==='number')input.step='any';
  input.value=value;
  input.onchange=()=>{
    if(type==='number' && (!input.value || !Number.isFinite(input.valueAsNumber) || Math.abs(input.valueAsNumber)>1e7)){input.value=value;return;}
    onchange(type==='number'?input.valueAsNumber:input.value);
  };
  wrapper.append(input);target.append(wrapper);
}
function renderDetail(){
  const panel=$('detail');panel.replaceChildren();
  const n=get(selected)??root();
  if(points!==null||workflow){panel.append(create('p','完成或取消当前描绘后可编辑属性。'));return;}
  if(metadata || n.kind==='root'){
    for(const [key,label] of [['name','器物名称'],['type','器型'],['part','默认部位'],['source','图像来源']]){
      field(panel,label,'text',data[key],value=>change(()=>{data[key]=value;if(key==='name')root().name=value;}));
    }
    return;
  }
  field(panel,'节点名称','text',n.name,value=>change(()=>n.name=value));
  field(panel,'结构类型','select',n.kind,value=>change(()=>{n.kind=value;n.params={};n.adjustments={};}),Object.entries(operators).filter(([k])=>k!=='root').map(([k,[label]])=>[k,label]));
  if(n.region){
    const redraw=button('重描轮廓',()=>{redrawing=n.region;rectangle=false;points=[];render();});
    redraw.disabled=points!==null;
    panel.append(redraw);
    field(panel,'纹饰类别','text',n.category??'',value=>change(()=>n.category=value));
    field(panel,'区域含义','select',isFish(n)?'fish':'other',value=>change(()=>{
      n.motif=value==='fish'?'fish':'other';
      if(value==='fish')delete n.terminal;
    }),[['other','一般纹样'],['fish','整鱼']]);
    field(panel,'证据状态','select',n.review??'可见',value=>change(()=>n.review=value),['可见','残缺','遮挡','边界待定']);
  }
  field(panel,'复核备注','textarea',n.note??'',value=>change(()=>n.note=value));
  for(const [key,label,type,value,options] of operators[n.kind][1]){
    if(n.kind==='repeat'&&((n.params.mode==='环向'&&['dx','dy'].includes(key))||(n.params.mode!=='环向'&&['cx','cy','angle'].includes(key))))continue;
    field(panel,label,type,n.params[key]??value,v=>change(()=>{n.params[key]=key==='count'?Math.max(1,Math.min(40,Math.trunc(v))):v;}),options);
  }
  const templates=branchRegions(n.id,true);
  const predicted=predict(n,templates);
  if(predicted.length){
    previewIndex=Math.min(previewIndex,predicted.length);
    const seen=new Set(data.nodes.filter(c=>c.parent===n.id&&c.instance&&c.instance<=predicted.length).map(c=>c.instance));
    panel.append(create('p','规则共 '+(predicted.length+1)+' 组 · 已关联 '+(seen.size+1)+' 组（可含部分区域）'));
    field(panel,'预览实例','select',previewIndex,value=>{previewIndex=Number(value);renderDetail();renderSurface();},predicted.map(({i})=>[i,'第 '+(i+1)+' 组']));
    for(const [key,label,fallback] of [['dx','微调水平位移',0],['dy','微调垂直位移',0],['scale','微调尺度倍率',1],['angle','微调角度',0]]){
      field(panel,label,'number',n.adjustments?.[previewIndex]?.[key]??fallback,value=>change(()=>{
        n.adjustments??={};n.adjustments[previewIndex]??={};
        n.adjustments[previewIndex][key]=key==='scale'?Math.max(.05,Math.min(5,value)):value;
      }));
    }
    panel.append(button('绑定勾选实标',()=>{
      const items=data.nodes.filter(c=>checked.has(c.id)&&c.region&&c.id!==n.id&&!descendants(data.nodes,c.id).includes(n.id));
      if(items.length!==1){message='请勾选一个有轮廓的节点，并在此选择要绑定的模板。';render();return;}
      const template=$('templateChoice').value;
      change(()=>{
        const previous=data.nodes.find(c=>c.parent===n.id&&c.instance===previewIndex&&c.template===template&&c.id!==items[0].id);
        if(previous){previous.parent=n.parent;delete previous.instance;delete previous.template;}
        Object.assign(items[0],{parent:n.id,instance:previewIndex,template});checked.clear();
      });
    }));
    const select=create('select');select.id='templateChoice';select.setAttribute('aria-label','实例对应的模板区域');
    for(const r of templates){const option=create('option',data.nodes.find(c=>c.region===r.id)?.name??'模板区域');option.value=r.id;select.append(option);}
    panel.append(select);
  }
  if(n.instance)panel.append(button('解除实例绑定',()=>change(()=>{n.parent=get(n.parent).parent;delete n.instance;delete n.template;})));
  const deleteNode=button('删除节点',()=>{
    if(!confirm('删除此节点及其子节点？可撤销。'))return;
    change(()=>{
      const removed=new Set(descendants(data.nodes,n.id));
      data.nodes=data.nodes.filter(c=>!removed.has(c.id));
      const used=new Set(data.nodes.map(c=>c.region));
      data.regions=data.regions.filter(r=>used.has(r.id));
      data.nodes.forEach(c=>{if(c.template&&!used.has(c.template)){delete c.template;delete c.instance;}});
      checked.clear();selected=n.parent;metadata=false;
    });
  });
  deleteNode.id='deleteNode';
  panel.append(deleteNode);
}
let workflow=null, replay=null;
const currentRegion=()=>get(selected)?.region;
function outlineContains(boundary, child){
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  function inside(p){
    let odd=false;
    for(let i=0;i<boundary.length;i++){
      const a=boundary[i], b=boundary[(i+1)%boundary.length];
      if(Math.abs(cross(sub(b,a),sub(p,a)))<1e-6 &&
        p[0]>=Math.min(a[0],b[0])-1e-6 && p[0]<=Math.max(a[0],b[0])+1e-6 &&
        p[1]>=Math.min(a[1],b[1])-1e-6 && p[1]<=Math.max(a[1],b[1])+1e-6)return true;
      if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])odd=!odd;
    }
    return odd;
  }
  return child.every((a,i)=>{
    if(!inside(a))return false;
    const direction=sub(child[(i+1)%child.length],a), cuts=[0,1];
    boundary.forEach((b,j)=>{
      const edge=sub(boundary[(j+1)%boundary.length],b), det=cross(direction,edge);
      if(Math.abs(det)<1e-8)return;
      const t=cross(sub(b,a),edge)/det, u=cross(sub(b,a),direction)/det;
      if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);
    });
    cuts.sort((a,b)=>a-b);
    return cuts.slice(1).every((end,j)=>{
      const t=(end+cuts[j])/2;
      return inside([a[0]+direction[0]*t,a[1]+direction[1]*t]);
    });
  });
}
function evidence(n){
  return {id:n.id,name:n.name,kind:n.kind,params:structuredClone(n.params),
    adjustments:structuredClone(n.adjustments),points:structuredClone(region(n.region).points)};
}
function record(type,parent,children=[],note=''){
  data.steps??=[];
  data.steps.push({type,parent:evidence(parent),children:children.map(evidence),note});
}
function renderWorkflow(){
  const pane=$('workflow');
  pane.replaceChildren();
  const live=get(selected);
  const busy=points!==null;
  const fish=isFish(live);
  const disabled=(label,action,off)=>{
    const b=button(label,action);b.disabled=off;pane.append(b);
  };
  if(workflow){
    const parent=get(workflow.parent);
    pane.append(create('strong','当前拆分 · '+parent.name));
    pane.append(create('p',fish?'请分别圈出并指定鱼头、鱼身、鱼尾，再提交。':'圈出同层子区域。可保留背景，框选可交叠，子区域须在父区域内。'));
    workflow.children.forEach((child,i)=>{
      const row=create('div');row.className='draft-row';
      const name=create('input');name.value=child.name;name.setAttribute('aria-label','子区域 '+(i+1)+' 名称');
      name.oninput=()=>child.name=name.value;name.disabled=busy;
      const remove=button('移除',()=>{workflow.children.splice(i,1);render();});remove.disabled=busy;
      if(fish){
        const role=create('select');role.setAttribute('aria-label','子区域 '+(i+1)+' 鱼纹部位');
        for(const value of ['',...fishParts]){
          const option=create('option',value||'选择部位');option.value=value;role.append(option);
        }
        role.value=child.role??'';role.disabled=busy;
        role.onchange=()=>{child.role=role.value;if(child.role)child.name=child.role;render();};
        row.append(role);
      }else{
        const mark=create('input');mark.type='checkbox';mark.checked=child.motif==='fish';mark.disabled=busy;
        mark.onchange=()=>{child.motif=mark.checked?'fish':undefined;};
        const label=create('label','整鱼');label.prepend(mark);row.append(label);
      }
      row.append(name,remove);pane.append(row);
    });
    const note=create('textarea');note.placeholder='拆分依据（选填）';note.setAttribute('aria-label','拆分依据');
    note.value=workflow.note;note.oninput=()=>workflow.note=note.value;note.disabled=busy;pane.append(note);
    const canSubmit=fish?hasFishParts(workflow.children):workflow.children.length>=2;
    disabled('提交本层拆分',()=>{
      const draft=workflow;
      if(!canSubmit)return;
      change(()=>{
        const children=draft.children.map((child,i)=>{
          const id=uid();
          data.regions.push({id,points:child.points});
          return node(child.role||child.name.trim()||'子区域 '+(i+1),'unit',parent.id,
            {region:id,motif:child.motif,role:child.role,terminal:fish});
        });
        data.nodes.push(...children);delete parent.terminal;
        record('split',parent,children,draft.note);traceOpen=true;
        folded.delete(parent.id);workflow=null;selected=parent.id;
      });
    },busy||!canSubmit);
    disabled('取消本层拆分',()=>{workflow=null;points=null;render();},false);
  }else{
    pane.append(create('strong','逐层标注'));
    pane.append(create('p',fish?'整鱼需继续拆成鱼头、鱼身、鱼尾。':currentRegion()?'选中一个区域后，可以拆成下一层或确认它是最小单元。':'先框选或连点圈出一个完整纹样区域。'));
    disabled('标注整体',()=>{
      selected=root().id;metadata=false;replay=null;
      message='请从左侧选择矩形框选或连点描绘。';render();
    },busy);
    disabled('拆分此区域',()=>{
      workflow={parent:live.id,children:[],note:''};replay=null;metadata=false;render();
    },busy||!currentRegion()||data.nodes.some(n=>n.parent===live.id));
    disabled(live?.terminal?'撤销最小单元标记':'确认为最小单元',()=>change(()=>{
      replay=null;live.terminal=!live.terminal;
      record(live.terminal?'terminal':'reopen',live);
    }),busy||fish||!currentRegion()||data.nodes.some(n=>n.parent===live.id));
  }
  const steps=data.steps??[];
  if(!steps.length)return;
  const trace=create('details');trace.open=traceOpen;trace.ontoggle=()=>traceOpen=trace.open;
  trace.append(create('summary','拆分记录 · '+steps.length+' 步'));
  const labels={whole:'选定整体',split:'拆分',terminal:'确认最小单元',reopen:'撤销单元标记'};
  steps.forEach((step,i)=>{
    const line=button((i+1)+' · '+labels[step.type]+' · '+step.parent.name+(step.children.length?' → '+step.children.map(n=>n.name).join('、'):''),()=>{
      replay=i;
      if(get(step.parent.id))choose(step.parent.id,false,true);
      else render();
    });
    line.disabled=busy||!!workflow;line.setAttribute('aria-pressed',String(i===replay));trace.append(line);
  });
  if(replay!==null && steps[replay]){
    const step=steps[replay];
    if(step.note)trace.append(create('p','拆分依据 · '+step.note));
    const preview=create('div');preview.className='step-tree';
    const card=n=>{
      const tile=create('div');tile.className='step-node';
      const src=crop(n.points);
      if(src){const img=create('img');img.src=src;img.alt='';tile.append(img);}
      tile.append(create('span',n.name));
      if(n.kind==='repeat'||n.kind==='symmetry'){
        const badge=create('span',n.kind==='repeat'?'横向重复 ×'+(n.params?.count??2):'对称 ×2');badge.className='badge';tile.append(badge);
      }
      if(n.adjustments&&Object.keys(n.adjustments).length){
        const badge=create('span','局部微调');badge.className='badge';tile.append(badge);
      }
      return tile;
    };
    preview.append(card(step.parent));
    if(step.children.length){
      const branch=create('div');branch.className='step-children';
      step.children.forEach(n=>branch.append(card(n)));preview.append(branch);
    }
    trace.append(preview);
    trace.append(button('退出步骤查看',()=>{replay=null;render();}));
  }
  pane.append(trace);
}
let traceOpen=false;

function render(){
  thumbnails.clear();
  $('title').textContent=data.name;
  $('source').textContent=[data.type,data.source].filter(Boolean).join(' · ');
  $('status').textContent=points!==null?(rectangle?'依次点击矩形的两个对角，Esc 取消。':'点击图像添点，至少三个点后按 Enter 闭合，Esc 取消。'):message;
  $('finish').hidden=$('cancel').hidden=points===null;
  $('finish').disabled=!points||points.length<3;
  $('draw').disabled=points!==null;
  $('rectangle').disabled=points!==null;
  $('add').disabled=points!==null||!!workflow;
  $('treeMode').disabled=points!==null||!!workflow;

  $('meta').disabled=points!==null;
  $('select').disabled=points===null;
  $('redrawTool').disabled=points!==null||!!workflow||!get(selected)?.region;
  $('deleteTool').disabled=points!==null||!!workflow||selected===root().id;
  $('groupTool').disabled=points!==null||!!workflow||checked.size<2;
  $('selection').textContent='当前选择 · '+(get(selected)?.name??'器物');
  $('group').disabled=checked.size<2||points!==null||!!workflow;
  $('undo').disabled=!history.length||points!==null||!!workflow;
  renderDetail();renderSurface();renderTree();renderRegions();renderWorkflow();
}
function activeParent(){
  const active=get(selected)??root();
  return active.kind==='unit' ? active.parent : active.id;
}
function finish(){
  if(!points||points.length<3)return;
  if(area(points)<1){$('status').textContent='请圈出有面积的区域。';return;}
  if(workflow){
    const boundary=region(get(workflow.parent).region).points;
    if(!outlineContains(boundary,points)||area(points)>=area(boundary)-1e-6){
      message='子区域必须位于父区域内且小于父区域，请重新圈选。';points=null;render();return;
    }
    workflow.children.push({name:'子区域 '+(workflow.children.length+1),points});
    points=null;render();return;
  }
  change(()=>{
    if(redrawing){
      region(redrawing).points=points;redrawing=null;points=null;return;
    }
    const id=uid();
    data.regions.push({id,points});
    const n=node('整体纹样区域','band',root().id,{region:id});
    data.nodes.push(n);folded.delete(n.parent);selected=n.id;points=null;metadata=false;
    record('whole',n);
    traceOpen=true;
    replay=null;
  });
}
svg.addEventListener('click',event=>{
  if(!points)return;
  const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if(point.x<0||point.y<0||point.x>data.image.width||point.y>data.image.height)return;
  const corner=[Math.round(point.x*10)/10,Math.round(point.y*10)/10];
  if(rectangle && points.length){
    const [x,y]=points[0], [a,b]=corner;
    if(Math.abs(x-a)*Math.abs(y-b)<1)return;
    points=[[x,y],[a,y],[a,b],[x,b]];
    finish();return;
  }
  points.push(corner);renderSurface();
  $('finish').disabled=points.length<3;
});
$('draw').onclick=()=>{replay=null;rectangle=false;points=[];render();};
$('rectangle').onclick=()=>{replay=null;rectangle=true;points=[];render();};
$('select').onclick=()=>$('cancel').click();
$('demo').onclick=()=>openProject(demo());
$('finish').onclick=finish;
$('cancel').onclick=()=>{points=null;redrawing=null;render();};
document.addEventListener('keydown',e=>{
  if(!points)return;
  if(e.key==='Escape')$('cancel').click();
  if(e.key==='Enter'&&!['INPUT','TEXTAREA','BUTTON','SELECT'].includes(e.target.tagName))finish();
});
$('meta').onclick=()=>{metadata=true;$('inspector').open=true;renderDetail();};
$('treeMode').onclick=()=>{
  fullTree=!fullTree;
  checked.clear();
  if(!fullTree)selected=initialSelection();
  render();
};
$('groupTool').onclick=()=>$('group').click();
$('redrawTool').onclick=()=>{
  redrawing=get(selected).region;rectangle=false;points=[];render();
};
$('deleteTool').onclick=()=>$('deleteNode')?.click();
$('plus').onclick=()=>{zoom=Math.min(6,zoom*1.3);renderSurface();};
$('minus').onclick=()=>{zoom=Math.max(.5,zoom/1.3);renderSurface();};
$('fit').onclick=()=>{zoom=1;renderSurface();};
$('add').onclick=()=>change(()=>{
  const parent=activeParent(),kind=parent===root().id?'part':'group';
  const n=node(kind==='part'?data.part||'新部位':'新组合',kind,parent);
  data.nodes.push(n);folded.delete(parent);selected=n.id;metadata=false;
});
$('group').onclick=()=>{
  const items=data.nodes.filter(n=>checked.has(n.id));
  if(items.length<2 || !items.every(n=>n.parent===items[0].parent&&!n.instance)){
    message='请选择同一层级、尚未绑定为实例的节点。';render();return;
  }
  change(()=>{
    const group=node('新组合','group',items[0].parent);
    data.nodes.push(group);items.forEach(n=>n.parent=group.id);
    selected=group.id;checked.clear();metadata=false;
  });
};
$('undo').onclick=()=>{
  const previous=history.pop();if(!previous)return;
  data=previous.data;workflow=null;replay=null;selected=previous.selected;checked.clear();refreshImage();save();render();
};
function openProject(project){
  change(()=>{
    data=project;workflow=null;replay=null;fullTree=false;selected=initialSelection();metadata=false;points=null;redrawing=null;zoom=1;
    folded.clear();checked.clear();refreshImage();
  });
}
function file(id,read,action){
  $(id).onchange=async()=>{
    const item=$(id).files[0];$(id).value='';
    if(!item)return;
    try{await action(await read(item),item);}
    catch(e){message=e.message||'无法读取此文件。';$('status').textContent=message;}
  };
}
function decode(src){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);img.onerror=()=>reject(Error('无法解码图像。'));img.src=src;
  });
}
$('upload').onclick=()=>$('imageFile').click();
$('load').onclick=()=>$('jsonFile').click();
file('jsonFile',f=>f.text(),async text=>{
  const d=validate(JSON.parse(text));
  const img=await decode(d.image.src);
  if(img.naturalWidth!==d.image.width||img.naturalHeight!==d.image.height)throw Error('图像尺寸与坐标基准不一致。');
  openProject(d);
});
file('imageFile',f=>new Promise((resolve,reject)=>{
  if(!['image/png','image/jpeg','image/webp'].includes(f.type)){reject(Error('请选择 PNG、JPEG 或 WebP。'));return;}
  const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f);
}),async (src,f)=>{
  const image=await decode(src);
  const name=f.name.replace(/\.[^.]+$/,'');
  const r=node(name,'root',null);
  openProject({version:1,name,type:'',part:'',source:f.name,image:{src,width:image.naturalWidth,height:image.naturalHeight},nodes:[r],regions:[]});
});
$('save').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const link=create('a');link.href=url;link.download=(data.name||'彩陶标注')+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
let activeView='regions';
function renderRegions(){
  const list=$('regionsList');
  list.replaceChildren();
  const query=$('regionFilter').value.trim().toLocaleLowerCase();
  const visit=(parent,depth)=>{
    for(const n of data.nodes.filter(item=>item.parent===parent)){
      const parentName=get(n.parent)?.name??'';
      if(n.region && (!query||[n.name,n.category,n.role,parentName].some(value=>value?.toLocaleLowerCase().includes(query)))){
        const row=create('div');row.className='region-row';
        const entry=button(n.name,()=>{$('hideRegions').checked=false;choose(n.id);});
        entry.className='region-entry';entry.style.paddingInlineStart=6+Math.min(depth,5)*9+'px';
        entry.setAttribute('aria-pressed',String(n.id===selected));
        entry.append(create('small',[parentName,n.terminal?'最小单元':n.category].filter(Boolean).join(' · ')));
        const box=create('input');box.type='checkbox';box.checked=checked.has(n.id);
        box.setAttribute('aria-label','勾选 '+n.name);
        box.onchange=()=>{
          box.checked?checked.add(n.id):checked.delete(n.id);
          renderTree();
          $('groupTool').disabled=$('group').disabled=checked.size<2||points!==null||!!workflow;
        };
        row.append(entry,box);list.append(row);
      }
      visit(n.id,depth+1);
    }
  };
  visit(root().id,0);
  if(!list.children.length)list.append(create('p',query?'没有匹配的区域。':'圈出整体后，区域会列在这里。'));
}
function setView(view){
  activeView=view;
  $('regionsPanel').hidden=view!=='regions';
  $('treePanel').hidden=view!=='tree';
  $('operators').hidden=view!=='tree';
  $('regionsTab').setAttribute('aria-pressed',String(view==='regions'));
  $('treeTab').setAttribute('aria-pressed',String(view==='tree'));
}
$('regionsTab').onclick=()=>setView('regions');
$('treeTab').onclick=()=>setView('tree');
$('regionFilter').oninput=renderRegions;
$('hideRegions').onchange=renderSurface;
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName))return;
  const id={v:'select',r:'rectangle',p:'draw'}[event.key.toLowerCase()];
  if(id&&!$(id).disabled){event.preventDefault();$(id).click();}
});
new ResizeObserver(renderSurface).observe($('viewport'));
refreshImage();render();













