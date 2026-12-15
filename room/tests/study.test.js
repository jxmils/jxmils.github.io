import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { screenLens, dragLook, desktopReveal } from '../src/room-motion.js';
import { createIvy } from '../src/window-ivy.js';
import { captureSeat, faceResolution } from '../src/seated-view.js';

test('an off-centre eye fits the whole monitor and remains square to it', () => {
  const center = new Vector3(0, 1.307, .365);
  const size = new Vector3(1.06,.6,.016);
  for (const [aspect,fov] of [[1360/840,56],[390/844,78],[21/9,56]]) {
    const camera = new PerspectiveCamera(fov,aspect,.05,900);
    camera.position.set(.62,1.88,-1.65);
    camera.lookAt(.62,1.88,.365);
    camera.updateMatrixWorld();
    const lens = screenLens(camera.position,center,size,fov,aspect);
    camera.zoom = lens.zoom;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] += lens.shiftX*lens.zoom;
    camera.projectionMatrix.elements[9] += lens.shiftY*lens.zoom;
    const p = center.clone().project(camera);
    assert.ok(Math.hypot(p.x,p.y)<1e-6);
    const edge = center.clone().addScaledVector(new Vector3(size.x,size.y,0),.5).project(camera);
    assert.ok(Math.abs(Math.max(Math.abs(edge.x),Math.abs(edge.y))-.94)<1e-6);
  }
});

test('reveal overlaps the flight and reversing mid-way is continuous', () => {
  const mid = desktopReveal(.8,0,1);
  assert.equal(desktopReveal(.5,0,1),0);
  assert.ok(Math.abs(mid-.5)<1e-8);
  assert.equal(desktopReveal(0,mid,0),mid);
  assert.equal(desktopReveal(.5,mid,0),0);
  assert.equal(desktopReveal(1,0,1),1);
});

test('touch drags retain the previous angle and stay bounded', () => {
  const origin = { x:360,y:220,lookX:-.42,lookY:.12 };
  const bounds = { width:390,height:844 };
  assert.deepEqual(dragLook(origin,360,220,bounds),{x:-.42,y:.12});
  assert.deepEqual(dragLook(origin,0,840,bounds),{x:-1,y:-.25});
});

test('window leaves sleep while idle, slow, or reduced motion is requested', () => {
  const ivy=createIvy(new Box3(new Vector3(-4,.84,1),new Vector3(-4,2.96,2.93)));
  ivy.step(.016,true,false);
  const angle = ivy.root.children[0].rotation.x;
  assert.notEqual(angle,0);
  ivy.step(.09,true,false);
  ivy.step(.01,false,false);
  assert.equal(ivy.root.children[0].rotation.x,angle);
  ivy.step(.016,true,true);
  assert.equal(ivy.root.children[0].rotation.x,0);
});

test('seated projection preserves resolution, and a change of eye requires live rendering', async () => {
  assert.equal(faceResolution(true,2048,2048),1280);
  assert.equal(faceResolution(false,8192,4320),2304);
  const calls = [];
  const renderer = {
    getSize:s=>s.set(900,600),getPixelRatio:()=>1.5,
    capabilities:{maxTextureSize:4096},
    setDrawingBufferSize:(...args)=>calls.push(args),
    copyFramebufferToTexture:()=>{}
  };
  const eye=new PerspectiveCamera();
  const directions = [];
  const seat = await captureSeat(renderer,eye,false,cam=>{
    directions.push(cam.getWorldDirection(new Vector3()));
  },()=>{});
  assert.equal(directions.length,6);
  assert.ok(directions.every(dir=>directions.filter(other=>dir.dot(other)>.999).length===1));
  assert.deepEqual(calls.at(-1),[900,600,1.5]);
  eye.rotateY(.25);
  assert.ok(seat.matches(eye));
  eye.position.z+=.1;
  assert.ok(!seat.matches(eye));
  renderer.capabilities.maxTextureSize=1024;
  assert.equal(await captureSeat(renderer,eye,false,()=>{},()=>{}),null);
});

test('GPU allocation failure restores the viewport and leaves live drawing available', async () => {
  const sizes=[];
  const renderer={
    getSize:v=>v.set(720,480),getPixelRatio:()=>2,
    setDrawingBufferSize:(...args)=>sizes.push(args),capabilities:{maxTextureSize:4096},
    getContext:()=>({drawingBufferWidth:720,drawingBufferHeight:480})
  };
  const result=await captureSeat(renderer,new PerspectiveCamera(),false,()=>{},()=>{});
  assert.equal(result,null);
  assert.deepEqual(sizes.at(-1),[720,480,2]);
});
