'use strict';
const operators = {
  group: ['组合', [['layout','布局','select','并列',['并列','分层','包含']]]],
  repeat: ['重复', [['mode','方向','select','直线',['直线','环向']],['count','总组数','number',2],['dx','水平间距','number',100],['dy','垂直间距','number',0],['cx','中心 X','number',450],['cy','中心 Y','number',260],['angle','每组角度（度）','number',180]]],
  symmetry: ['对称', [['mode','方式','select','镜像',['镜像','旋转']],['cx','轴或中心 X','number',450],['cy','中心 Y','number',260],['angle','轴倾角或旋转角（度）','number',0]]],
  gradient: ['渐变', [['count','总组数','number',3],['dx','水平间距','number',90],['dy','垂直间距','number',0],['scale','每组尺度倍率','number',1.1],['angle','每组角度增量（度）','number',0]]],
  part: ['部位', []], band: ['纹带', []], unit: ['单元', []], root: ['器物', []]
};
function descendants(nodes, id) {
  return [id, ...nodes.filter(n => n.parent === id).flatMap(n => descendants(nodes, n.id))];
}
function predict(node, regions) {
  if (!['repeat','symmetry','gradient'].includes(node.kind) || !regions.length) return [];
  const p = Object.fromEntries(operators[node.kind][1].map(([k,, ,v]) => [k,node.params[k] ?? v]));
  const points = regions.flatMap(r => r.points);
  const mean = axis => points.reduce((sum, point) => sum + point[axis], 0) / points.length;
  const cx = node.kind === 'gradient' ? mean(0) : p.cx;
  const cy = node.kind === 'gradient' ? mean(1) : p.cy;
  const count = node.kind === 'symmetry' ? 2 : Math.max(1, Math.min(40, Math.trunc(p.count)));
  return Array.from({length: count - 1}, (_, index) => {
    const i = index + 1;
    const adjustment = node.adjustments?.[i] ?? {};
    const scale = (node.kind === 'gradient' ? Math.pow(Math.max(.05, Math.min(3,p.scale)),i) : 1);
    const radial = node.kind === 'symmetry' || p.mode === '环向';
    const angle = (radial || node.kind === 'gradient' ? p.angle * i : 0) * Math.PI / 180;
    return { i, polygons: regions.map(r => r.points.map(([x,y]) => {
      const a = (x - cx) * scale, b = (y - cy) * scale;
      const mirror = node.kind === 'symmetry' && p.mode === '镜像';
      const u = mirror ? -a*Math.cos(2*angle)-b*Math.sin(2*angle) : a*Math.cos(angle)-b*Math.sin(angle);
      const v = mirror ? -a*Math.sin(2*angle)+b*Math.cos(2*angle) : a*Math.sin(angle)+b*Math.cos(angle);
      return [cx+u+(radial ? 0 : p.dx*i)+(adjustment.dx ?? 0), cy+v+(radial ? 0 : p.dy*i)+(adjustment.dy ?? 0)];
    })).map(poly => {
      const center = axis => poly.reduce((sum, point) => sum + point[axis], 0) / poly.length;
      const x0 = center(0), y0 = center(1), angle = (adjustment.angle ?? 0)*Math.PI/180;
      const scale = adjustment.scale ?? 1;
      return poly.map(([x,y]) => [x0+scale*((x-x0)*Math.cos(angle)-(y-y0)*Math.sin(angle)),y0+scale*((x-x0)*Math.sin(angle)+(y-y0)*Math.cos(angle))]);
    }) };
  });
}
function validate(d) {
  const object = x => x && typeof x === 'object' && !Array.isArray(x);
  const text = x => typeof x === 'string';
  const finite = x => Number.isFinite(x) && Math.abs(x) <= 1e7;
  if (d?.version !== 1 || !object(d.image) || !/^data:image\/(png|jpeg|webp);base64,/.test(d.image.src)
    || ![d.image.width,d.image.height].every(x => finite(x) && x > 0)
    || !['name','source','type','part'].every(k => text(d[k]))
    || !Array.isArray(d.nodes) || !Array.isArray(d.regions)) throw Error('无效的项目格式或版本');
  const ids = new Set();
  for (const r of d.regions) {
    if (!object(r) || !text(r.id) || ids.has(r.id) || !Array.isArray(r.points) || r.points.length < 3 ||
      !r.points.every(p => Array.isArray(p) && p.length === 2 && p.every(finite))) throw Error('区域坐标或编号无效');
    ids.add(r.id);
  }
  const regionIds = new Set(ids);
  const nodes = new Map();
  for (const n of d.nodes) {
    if (!object(n) || !text(n.id) || ids.has(n.id) || !text(n.name) || !Object.hasOwn(operators,n.kind)
      || !object(n.params) || (n.adjustments != null && (!object(n.adjustments) || !Object.values(n.adjustments).every(v => object(v) && Object.values(v).every(finite))))
      || (n.region != null && !regionIds.has(n.region)) || (n.template != null && !regionIds.has(n.template))) throw Error('语法节点或区域引用无效');
    for (const [key,,type,,options] of operators[n.kind][1]) {
      if (Object.hasOwn(n.params,key) && !(type === 'number' ? finite(n.params[key]) : options.includes(n.params[key]))) throw Error('算子参数无效');
    }
    ids.add(n.id);
    nodes.set(n.id,n);
  }
  if (d.nodes.filter(n => n.kind === 'root' && n.parent === null).length !== 1) throw Error('需要一个器物根节点');
  for (const n of d.nodes) {
    const chain = new Set([n.id]);
    let current = n;
    while (current.parent !== null) {
      if (!nodes.has(current.parent) || chain.has(current.parent)) throw Error('层级引用无效或存在循环');
      chain.add(current.parent);
      current = nodes.get(current.parent);
    }
    if (current.kind !== 'root' || (n.kind === 'root' && n.parent !== null)) throw Error('器物层级无效');
  }
  if (d.steps !== undefined) {
    const snapshot = n => object(n) && text(n.id) && text(n.name) &&
      Array.isArray(n.points) && n.points.length >= 3 &&
      n.points.every(p => Array.isArray(p) && p.length === 2 && p.every(finite));
    if (!Array.isArray(d.steps) || !d.steps.every(step => object(step) &&
      ['whole','split','terminal','reopen'].includes(step.type) &&
      snapshot(step.parent) && text(step.note) && Array.isArray(step.children) &&
      step.children.every(snapshot) && (step.type === 'split' ? step.children.length >= 2 : step.children.length === 0))) {
      throw Error('拆分记录格式无效');
    }
  }
  return d;
}
if (typeof module !== 'undefined') module.exports = {predict,validate,descendants};

