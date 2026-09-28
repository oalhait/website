import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPlantModel, advancePlantModel, nodeLeafSites, modelLimits } from './development.ts';
import { juniperDefinition, beanDefinition } from './development-species.ts';
import { add, mul, difference } from './shoot-geometry.ts';

const distance = (a: {x:number;y:number;z:number}, b: {x:number;y:number;z:number}) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);

test('one shared core replays both species across batches and trusted JSON resumes', () => {
  for (const definition of [juniperDefinition, beanDefinition]) {
    const initial = createPlantModel(definition, 3);
    const final = advancePlantModel(initial, 150);
    assert.deepEqual(final, advancePlantModel(advancePlantModel(initial, 43), 107));
    assert.deepEqual(final, advancePlantModel(JSON.parse(JSON.stringify(advancePlantModel(initial, 43))), 107));
    assert.equal(initial.day, 0);
    assert.notDeepEqual(final, advancePlantModel(createPlantModel(definition, 4), 150));
  }
});

test('juniper nodes have three independent 120-degree attachments and alternating 60-degree phase', () => {
  const plant = advancePlantModel(createPlantModel(juniperDefinition, 1), 30);
  for (const axis of plant.axes) for (const node of axis.nodes) {
    const sites = nodeLeafSites(plant, node);
    assert.equal(sites.length, 3);
    for (let i=0;i<3;i++) {
      const a=sites[i].radial,b=sites[(i+1)%3].radial;
      assert.ok(Math.abs(a.x*b.x+a.y*b.y+a.z*b.z+0.5)<1e-9);
    }
    assert.equal(node.phase, (node.index * 60) % 360);
  }
});

test('new organs appear while earlier stems and leaves expand independently', () => {
  const p = advancePlantModel(createPlantModel(juniperDefinition, 1), 5);
  const nodes=p.axes[0].nodes;
  assert.ok(nodes.length>1);
  assert.ok(nodes.some(n=>n.stemFraction<1 && n.leafFraction>n.stemFraction));
  assert.ok(nodes.filter(n=>n.stemFraction<1).length>1);
});

test('bean changes from opposite simple leaves to compound foliage on the continuing axis', () => {
  const p=advancePlantModel(createPlantModel(beanDefinition, 2),30);
  const first=p.axes[0].nodes[0], later=p.axes[0].nodes.find(n=>n.type==='compound')!;
  assert.ok(later);
  assert.equal(nodeLeafSites(p,first).length,2);
  assert.equal(p.definition.shoots[first.type].leaf.leaflets,1);
  assert.equal(nodeLeafSites(p,later).length,1);
  assert.equal(p.definition.shoots[later.type].leaf.leaflets,3);
  assert.ok(p.events.some(e=>e.reason==='unit-resumed' && e.axisId===p.axes[0].id));
});

test('ordinary juniper shoots can branch and continue beyond their first growth unit', () => {
  const p=advancePlantModel(createPlantModel(juniperDefinition, 1),300);
  assert.ok(p.axes.some(a=>a.parentAxisId!==null && a.unit>0));
  assert.ok(p.axes.some(a=>a.parentAxisId!==null && p.axes.some(b=>b.parentAxisId===a.id)));
  assert.ok(p.events.some(e=>e.reason==='unit-resumed' && e.day>150));
  assert.equal(p.day,300);
  assert.equal(p.status,'running');
});

test('children and leaves remain attached as supporting stems finish elongating', () => {
  const definition=structuredClone(juniperDefinition);
  for (const type of Object.values(definition.shoots)) {
    type.buds.delay=[0,0]; type.buds.threshold=[0,0]; type.buds.apicalControl=0;
    type.stemRate=0.04; type.leafRate=0.5; type.buds.maxLaterals=[1,1];
  }
  const young=advancePlantModel(createPlantModel(definition,1),5);
  assert.ok(young.axes.length>1);
  const older=advancePlantModel(young,10);
  for (const p of [young,older]) for (const a of p.axes) {
    if(a.parentAxisId!==null) {
      const parent=p.axes.find(x=>x.id===a.parentAxisId)!;
      assert.ok(distance(a.nodes[0].start,parent.nodes[a.parentNode!].end)<1e-9);
    }
    for (const n of a.nodes) for (const site of nodeLeafSites(p,n)) {
      assert.ok(distance(site.base,add(n.end,mul(site.radial,n.radius)))<1e-9);
    }
  }
  const child=young.axes[1];
  assert.ok(distance(child.nodes[0].start,older.axes.find(a=>a.id===child.id)!.nodes[0].start)>0);
});

test('environment pauses can recover while expired buds never revive', () => {
  const initial=createPlantModel(beanDefinition,1);
  const paused=advancePlantModel(initial,60,()=>({light:0,water:1,temperatureC:22}));
  assert.ok(paused.axes.some(a=>a.reason==='environment-limited'));
  assert.ok(paused.buds.some(b=>b.state==='dead'));
  const recovered=advancePlantModel(paused,10);
  assert.ok(recovered.axes[0].nodes.length>paused.axes[0].nodes.length);
  for (const b of paused.buds.filter(b=>b.state==='dead')) assert.equal(recovered.buds.find(x=>x.id===b.id)!.state,'dead');
});

test('a scene provider receives current plant-local positions without requiring a sun object', () => {
  const queries: {position:{x:number;y:number;z:number};day:number;organId:string}[]=[];
  advancePlantModel(createPlantModel(juniperDefinition,1),10,q=>{
    queries.push(q); return {light:1,water:1,temperatureC:22};
  });
  assert.ok(queries.length>10);
  assert.ok(queries.every(q=>[q.position.x,q.position.y,q.position.z,q.day].every(Number.isFinite)));
  assert.ok(queries.some(q=>q.organId.includes('bud')));
});

test('limits stop explicitly instead of presenting a computational cap as biological maturity', () => {
  const initial=createPlantModel(juniperDefinition,1,{...modelLimits,maxNodes:2});
  const p=advancePlantModel(initial,100);
  assert.equal(p.status,'capacity');
  assert.ok(p.day<100);
  assert.ok(p.events.some(e=>e.reason==='capacity-limit'));
});

test('species definitions and environment samples are validated at the public boundary', () => {
  const bad=structuredClone(juniperDefinition);bad.shoots.extension.nextType='missing';
  assert.throws(()=>createPlantModel(bad,1));
  assert.throws(()=>createPlantModel(juniperDefinition,NaN));
  assert.throws(()=>advancePlantModel(createPlantModel(juniperDefinition,1),1,()=>({light:NaN,water:1,temperatureC:22})));
  assert.throws(()=>advancePlantModel(createPlantModel(juniperDefinition,1),1.5));
});

test('all eight seeds keep finite connected geometry and distinct topology through day 300', () => {
  const signatures=new Set<string>();
  for(const definition of [juniperDefinition,beanDefinition]) for(let seed=1;seed<=8;seed++) {
    const p=advancePlantModel(createPlantModel(definition,seed),300);
    assert.equal(p.day,300);
    assert.equal(p.status,'running');
    signatures.add(p.axes.map(a=>`${a.parentAxisId}:${a.parentNode}:${a.nodes.length}`).join('|'));
    for(const a of p.axes) for(const [i,n] of a.nodes.entries()) {
      assert.ok([n.end.x,n.end.y,n.end.z,n.stemFraction,n.leafFraction].every(Number.isFinite));
      assert.ok(n.stemFraction>0 && n.stemFraction<=1 && n.leafFraction>0 && n.leafFraction<=1);
      assert.ok(Math.abs(distance(n.start,n.end)-n.targetLength*n.stemFraction)<1e-7);
      if(i>0) assert.ok(distance(n.start,a.nodes[i-1].end)<1e-9);
      assert.ok(Math.abs(Math.hypot(...Object.values(difference(n.end,n.start)))-n.targetLength*n.stemFraction)<1e-7);
    }
  }
  assert.ok(signatures.size>8);
});

test('light input slows development without changing the stored definition', () => {
  const start = createPlantModel(juniperDefinition, 1);
  const full = advancePlantModel(start, 30);
  const dim = advancePlantModel(start, 30, () => ({ light: 0.5, water: 1, temperatureC: 22 }));
  assert.ok(dim.axes[0].nodes.length <= full.axes[0].nodes.length);
  assert.ok(dim.axes.reduce((sum,a)=>sum+a.nodes.length,0) < full.axes.reduce((sum,a)=>sum+a.nodes.length,0));
  assert.deepEqual(full.definition, dim.definition);
  assert.equal(start.axes[0].nodes[0].stemFraction, 0.05);
});

test('invalid geometry and unsupported subdaily initiation are rejected before growth', () => {
  for (const mutate of [
    (d: typeof juniperDefinition) => { d.direction = {x:0,y:0,z:0}; },
    (d: typeof juniperDefinition) => { d.shoots.extension.interval = 0.5; },
    (d: typeof juniperDefinition) => { d.shoots.extension.buds.activity = 2; },
    (d: typeof juniperDefinition) => { d.shoots.extension.leaf.leaflets = 4 as 1; },
  ]) {
    const definition = structuredClone(juniperDefinition); mutate(definition);
    assert.throws(() => createPlantModel(definition, 1));
  }
});

test('a full growth unit reports expansion immediately after its final node appears', () => {
  const p = advancePlantModel(createPlantModel(beanDefinition, 1), 30);
  const root = p.axes[0];
  assert.equal(root.unitNodeCount, root.targetNodes);
  assert.equal(root.reason, 'unit-expanding');
});
