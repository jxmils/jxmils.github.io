import * as THREE from 'three';

// Preserve the clay palette. Satin, lacquer, glazed clay and timber each
// catch a different amount of the warm shelf light.
const finishes = new Map([
  ['DeskWood',[.48,0,0xffebda]],['Architectural shelf oak',[.51,0,0xffe6ce]],
  ['MonitorShell',[.4,.26]],['MonitorStand',[.33,.54]],['KeyboardBody',[.46,.2]],
  ['PosterFrameBlackMetal',[.36,.48]],['HeritageFrameWood',[.48,0]],
  ['CoffeeMugMat',[.29,0]],['DeskPlantPotMat',[.42,0]],['BlackWindowFrame',[.42,.19]],
  ['DecorBrass',[.32,.55]],['Architectural Odysseus aged brass',[.32,.58]],
  ['DeskMatMat',[.79,0]],['MonitorScreenMat',[.22,.05]],
]);

function falloff(glow) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createRadialGradient(64,64,0,64,64,64);
  for(const [stop,alpha] of (glow ? [[0,1],[.21,.48],[.5,.11],[1,0]] :
    [[0,1],[.42,.84],[.75,.23],[1,0]])){
    gradient.addColorStop(stop, 'rgba(255,255,255,'+alpha+')');
  }
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,128,128);
  return new THREE.CanvasTexture(canvas);
}

export function finishStudy(root, scene) {
  const seen=new Set(), glow=falloff(true), shade=falloff(false);
  const shadow=new THREE.MeshBasicMaterial({map:shade,color:0x170e09,transparent:true,
    opacity:.58,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const plane=new THREE.PlaneGeometry(1,1);
  const surface = name => new THREE.Box3().setFromObject(root.getObjectByName(name)).max.y;
  const desk=surface('DeskTop'), shelf=surface('MonitorRiser');
  const bulb=new THREE.SpriteMaterial({map:glow,color:0xffb566,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,opacity:.57,toneMapped:false});
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh)return;
    for(const m of [o.material].flat()){
      if(seen.has(m))continue;
      seen.add(m);
      const finish=finishes.get(m.name);
      if(finish){
        const [roughness,metalness,tint]=finish;
        m.roughness=roughness;
        m.metalness=metalness;
        if(tint)m.color.multiply(new THREE.Color(tint));
      }
      if(m.map && /Wood|oak|Print|Poster|Portrait|Art|Screen/.test(m.name))m.map.anisotropy=4;
    }
    if(/^StringLightBulb|^HomeLabMoon$|^DeskLampGlow$/.test(o.name)){
      const halo=new THREE.Sprite(bulb);
      const size=o.name==='HomeLabMoon' ? .63 : o.name==='DeskLampGlow' ? .34 : .28;
      new THREE.Box3().setFromObject(o).getCenter(halo.position);
      halo.position.z-=size*.18;
      halo.scale.setScalar(size);
      scene.add(halo);
    }
    if(/^(DeskPlantPot|DeskSidePot|DeskPothosPot|DeskFigure[01]|HeadsetStandBase|BearPlush|RadcamMini|CoffeeMug|PenCup|DeskLampBase|MonitorBase|SpeakerLeft|SpeakerRight|MonitorRiserSupport[LR])$/.test(o.name)){
      const box=new THREE.Box3().setFromObject(o);
      const span=box.getSize(new THREE.Vector3());
      const contact=new THREE.Mesh(plane,shadow);
      box.getCenter(contact.position);
      contact.position.y=(/^(Speaker|MonitorBase)/.test(o.name)?shelf:desk)+.0015;
      contact.rotation.x=-Math.PI/2;
      contact.scale.set(span.x*1.75,span.z*1.6,1);
      scene.add(contact);
    }
  });
}
