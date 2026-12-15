import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { arrangeStudy } from '../src/study-layout.js';

// Inspect the actual export in Node without decoding texture pixels.
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
const asset = process.env.STUDY_ASSET || 'room.glb';
const data = await readFile(new URL('../src/assets/' + asset, import.meta.url));
const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.length), '');
arrangeStudy(scene);

function parts(pattern) {
  const matches = scene.children.filter(o => new RegExp('^(' + pattern + ')').test(o.name));
  assert.ok(matches.length, 'Missing ' + pattern);
  return matches;
}

function bounds(pattern) {
  const box = new Box3();
  for (const part of parts(pattern)) box.expandByObject(part);
  return box;
}

// The keys belong to the keyboard, the handle to the mug, etc. Separate
// the riser legs from the board to allow books in the opening underneath.
const props = [
  'DeskMat', 'KeyboardBase|Keycap', 'Mouse', 'Notepad', 'DeskPen', 'DeskFigure0',
  'DeskFigure1', 'SpeakerLeft', 'SpeakerRight', 'Monitor(Body|Screen|Webcam|Neck|Base)',
  'MonitorRiser$', 'MonitorRiserSupportL', 'MonitorRiserSupportR', 'RiserBook',
  'TowerPC', 'iPad', 'ApplePencil', 'Coffee', 'Headset', 'DeskLamp', 'DeskBook',
  'DeskVase|Flower|ClayDaisy', 'DeskPlant', 'Pen', 'Bear', 'DeskPothos', 'DeskSide',
  'RadcamMini', 'DeskPaper', 'PersonalDetailNewton',
];
const shelf = [
  'ArchPersonalMemoryShelf', 'ArchPersonalPortrait', 'ArchPersonalShelfBook|ArchPersonalBookPages',
  'PersonalDetailDeathStar', 'ArchPersonalNMSU', 'ArchPersonalShelfPlant(Pot|Soil|Stem|Leaf)',
  'ArchPersonalProjectShelf', 'ArchPersonalProjectPlant', 'ArchPersonal(TechnicalBook|BookSpine|BookBand)',
];
const wall = [
  'ResearchLibraryShelf', 'LibraryBook|BookSpine|BookGoldBand',
  'LibraryPothos(Pot|Soil|Stem|Leaf)', 'ShelfFern', 'ShelfGlobe|GlobeBase|GlobeOrbit',
  'StringLight', 'WallClock', 'Topology(Card|Pin|Thread)', 'Poster.*Imagination',
  'Poster(?!.*Imagination)', 'LabNote', 'Pegboard(PlantPot|Leaf)', 'Pegboard(Frame|Print|Sketch)',
  'LibraryWarmStrip',
];
const sideWall = [
  'ArchOdysseusShelf$', 'ArchOdysseusShelfBracket', 'ArchOdysseusBook',
  'ArchOdysseusArmillary', 'TopologyWallPrint', 'OriginQuotePrint', 'ArchOdysseusArcher',
  'ArchRightWallPlaster',
];
const tolerance = .0001;
for (const [name, groups] of [['desk', props], ['shelf', shelf], ['back wall', wall], ['side wall', sideWall]]) {
  test(name + ' props have independent space', () => {
    const boxes = groups.map(bounds);
    for (const [i, box] of boxes.entries()) {
      for (let j = 0; j < i; j++) {
        const depth = box.clone().intersect(boxes[j]).getSize(new Vector3());
        assert.ok(Math.min(depth.x, depth.y, depth.z) < tolerance, groups[i] + ' intersects ' + groups[j]);
      }
    }
  });
}

test('desk props rest on their supports and stay inside the desk', () => {
  const desk = bounds('DeskTop$');
  for (const prop of props) {
    const box = bounds(prop);
    for (const axis of ['x', 'z']) {
      assert.ok(box.min[axis] >= desk.min[axis] && box.max[axis] <= desk.max[axis], prop);
    }
    let floor = desk.max.y;
    if (/^(Keyboard|Mouse|Notepad|DeskPen)/.test(prop)) floor = bounds('DeskMat$').max.y;
    if (/^(Speaker|Monitor\()/.test(prop)) floor = bounds('MonitorRiser$').max.y;
    if (prop.startsWith('DeskVase')) floor = bounds('DeskBook').max.y;
    if (prop === 'MonitorRiser$') floor = bounds('MonitorRiserSupportL').max.y;
    assert.ok(Math.abs(box.min.y - floor) < .00025, prop + ' is off its support');
  }
});

test('the plant drapes around the shelf and both lines of lettering clear the display', () => {
  checkDrape('ArchPersonalShelfPlant', 'ArchPersonalMemoryShelf', 'x');
  checkDrape('LibraryPothos', 'ResearchLibraryShelf', 'z');
  const sign = bounds('ArchPersonalNMSU');
  assert.ok(sign.max.y < bounds('ArchPersonalNewMexicoFrame').min.y);
  for (const prop of ['PersonalDetailDeathStar','ArchPersonalPortrait','ArchPersonalShelfPlant']) {
    assert.ok(bounds(prop).max.y < sign.min.y, prop);
  }
});

function checkDrape(plant, support, axis) {
  const board = bounds(support);
  assert.ok(bounds(plant + 'TrailingLeaf').max[axis] < board.min[axis]);
  // A bounding box around a curved stem encloses the lip. Check each mesh
  // segment instead, including the point where the stem changes direction.
  for (const vine of parts(plant + 'Vine')) {
    const points = vine.geometry.attributes.position;
    const indices = vine.geometry.index;
    for (let i = 0; i < indices.count; i += 3) {
      const tri = new Box3();
      for (let j = i; j < i + 3; j++) {
        tri.expandByPoint(new Vector3().fromBufferAttribute(points, indices.getX(j)).applyMatrix4(vine.matrixWorld));
      }
      assert.ok(!tri.intersectsBox(board), vine.name);
    }
  }
}

test('both desk figures appear completely below the bezel from the chair', () => {
  // Compare ray slopes in the vertical plane. Looking around and zooming
  // change the visible portion of the room but keep the same eye position.
  const eye = scene.getObjectByName('Camera').getWorldPosition(new Vector3());
  const bezel = bounds('MonitorBody');
  const bottom = (bezel.min.y - eye.y) / (bezel.min.z - eye.z);
  for (const name of ['DeskFigure0', 'DeskFigure1']) {
    const figure = bounds(name);
    const top = (figure.max.y - eye.y) / (figure.max.z - eye.z);
    assert.ok(top + .025 < bottom, name + ' crosses the bezel from the chair');
  }
});

test('the enlarged books and armillary base sit on the side shelf', () => {
  const board = bounds('ArchOdysseusShelf$');
  for (const prop of ['ArchOdysseusBook', 'ArchOdysseusArmillaryBase']) {
    const box = bounds(prop);
    assert.ok(Math.abs(box.min.y - board.max.y) < tolerance, prop);
    for (const axis of ['x', 'z']) {
      assert.ok(box.min[axis] >= board.min[axis] && box.max[axis] <= board.max[axis], prop);
    }
  }
});
