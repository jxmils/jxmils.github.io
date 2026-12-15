import { Box3, CylinderGeometry, CatmullRomCurve3, TorusGeometry, TubeGeometry, Vector3 } from 'three';

// The exported props are independent siblings, including every key, leaf and
// ornament detail. Move each assembly about its footprint before static batching.
export function arrangeStudy(root) {
  const byName = new Map(root.children.map(o => [o.name, o]));
  const part = name => byName.get(name);
  const select = pattern => root.children.filter(o => pattern.test(o.name));
  function bounds(objects) {
    const box = new Box3();
    for (const o of objects) box.expandByObject(o);
    return box;
  }
  function place(pattern, x, floor, z, scale = 1) {
    const parts = select(pattern);
    const box = bounds(parts);
    const anchor = box.getCenter(new Vector3());
    anchor.y = box.min.y;
    const target = new Vector3(x, floor, z);
    for (const object of parts) {
      object.position.sub(anchor).multiplyScalar(scale).add(target);
      object.scale.multiplyScalar(scale);
    }
    return floor + scale * (box.max.y - box.min.y);
  }

  const desk = bounds([part('DeskTop')]).max.y;
  const riser = bounds([part('MonitorRiser')]).max.y;
  const mat = place(/^DeskMat/, -.12, desk, -.18);
  place(/^(KeyboardBase|Keycap)/, -.055, mat, -.156);
  place(/^Mouse$/, -.466, mat, -.192);
  const seam = part('MouseButtonLine');
  seam.rotation.y = Math.PI / 2;
  seam.scale.x *= .39;
  seam.position.set(-.466, mat + .029, -.182);
  place(/^Notepad/, .356, mat, -.155, .81);
  place(/^DeskPen$/, .346, mat, -.334);
  // Leave the sightline to the entire bezel clear, including during zoom.
  place(/^DeskFigure0/, .568, desk, .125, .87);
  place(/^DeskFigure1/, -.584, desk, .126);
  place(/^SpeakerLeft/, .666, riser, .395);
  place(/^SpeakerRight/, -.666, riser, .395);
  place(/^MonitorWebcam/, 0, bounds([part('MonitorBody')]).max.y, .44);

  const tablet = place(/^iPad$/, .948, desk, -.174, .82);
  part('iPadLogo').rotation.x = Math.PI / 2;
  part('iPadLogo').scale.z *= .15;
  place(/^iPadLogo$/, .948, tablet, -.174, .82);
  part('ApplePencil').rotation.set(Math.PI / 2, 0, 0);
  place(/^ApplePencil$/, 1.217, desk, -.177);
  part('CoffeeSurface').position.y = .902;
  place(/^Coffee/, .604, desk, -.353);

  // Rest the open arch of the headphones on the stand.
  const band = part('HeadsetBand');
  band.geometry = new TorusGeometry(.073, .012, 12, 36, Math.PI);
  band.scale.setScalar(1);
  band.rotation.set(0, 0, 0);
  band.position.y = 1.135;
  const post = part('HeadsetStandPost');
  post.scale.y *= .35 / .245;
  post.position.y = .998;
  const hook = part('HeadsetStandHook');
  hook.position.y = 1.184;
  hook.scale.x *= .44;
  place(/^Headset/, .94, desk, .182);
  // Raise the swing arm above the headphones while keeping the post seated.
  const lift = .185;
  const lampPost = part('DeskLampPost');
  lampPost.position.y += lift / 2;
  lampPost.scale.y *= 1 + lift / .38;
  for (const o of select(/^DeskLamp(Arm|Shade|Glow)/)) o.position.y += lift;
  place(/^DeskLamp/, 1.194, desk, .447);
  const books = place(/^DeskBook/, 1.481, desk, .112);
  place(/^(DeskVase|Flower|ClayDaisyPetal)/, 1.481, books, .112);
  part('DeskPlantSoil').position.y = .845;
  for (const o of select(/^DeskPlant(Center)?Leaf/)) o.position.y -= .043;
  place(/^DeskPlant/, 1.155, desk, .13);
  place(/^PenCup$/, 1.362, desk, -.16);
  for (const [i, name] of ['PenBlue','PenOrange','PenRed'].entries()) {
    const pen = part(name);
    pen.rotation.set(.1 * i, 0, -.16 * (i - 1));
    pen.position.set(1.362 + .028 * (i - 1), desk + .106, -.17 + i * .011);
  }

  place(/^TowerPC/, -1.038, desk, .398);
  place(/^Bear/, -.89, desk, -.034, .78);
  place(/^DeskPothos/, -1.55, desk, .315, .87);
  place(/^DeskSide/, -1.18, desk, -.135, .84);
  place(/^RadcamMini/, -1.53, desk, -.003, .9);
  place(/^DeskPaper/, -.95, desk, -.411, .83);
  place(/^PersonalDetailNewton/, -1.395, desk, -.426, .9);

  // Extend the side shelf along the wall and out from it. The ring of the
  // armillary needs more depth than the books to clear the plaster.
  const side = part('ArchOdysseusShelf');
  side.scale.x *= 1.91;
  side.scale.z *= 1.33;
  const sideTop = place(/^ArchOdysseusShelf$/, -3.634, 2.475, -.597);
  for (const bracket of select(/^ArchOdysseusShelfBracket/)) {
    bracket.position.y += .22;
    bracket.position.z = bracket.position.z > -1 ? .222 : -1.414;
  }
  place(/^ArchOdysseusBook/, -3.578, sideTop, -.064, 1.75);
  for (const title of select(/^ArchOdysseusBookTitle/)) {
    title.rotateOnWorldAxis(new Vector3(1, 0, 0), Math.PI / 2);
    title.position.y = sideTop + .3;
    title.scale.multiplyScalar(2.65);
  }
  place(/^ArchOdysseusArmillary/, -3.607, sideTop, -1.03, 1.58);
  place(/^TopologyWallPrint/, -3.871, 1.475, -.214, 1.36);
  place(/^OriginQuotePrint/, -3.871, 1.554, -1.219, 1.26);
  part('OriginQuotePrintPaper').scale.multiplyScalar(1.13);
  part('OriginQuotePrintText').scale.multiplyScalar(1.76);

  place(/^ArchPersonalDPhilLabel$/, 3.784, 1.04, 1.94, 1.39);
  place(/^ArchPersonalARIA$/, 3.784, .96, 1.94, 1.62);
  part('TopologyWallPrintImage').scale.multiplyScalar(1.12);

  const shelf = bounds([part('ArchPersonalMemoryShelf')]);
  const top = shelf.max.y;
  place(/^ArchPersonalPortrait/, 3.62, top, -2.235);
  let stack = top;
  for (const suffix of ['', '001', '002']) {
    stack = place(new RegExp('^ArchPersonal(ShelfBook|BookPages)' + suffix + '$'), 3.651, stack, -1.835);
  }
  place(/^PersonalDetailDeathStar/, 3.65, stack, -1.835, .65);
  part('ArchPersonalNMSU').position.y += .098;
  part('ArchPersonalNMSUDegrees').position.y += .12;
  place(/^ArchPersonalShelfPlant(Pot|Soil|Stem|Leaf)/, 3.62, top, -1.412, .88);
  drapePlant(select(/^ArchPersonalShelfPlantVine/),
    select(/^ArchPersonalShelfPlantTrailingLeaf/), shelf);
  const projectTop = bounds([part('ArchPersonalProjectShelf')]).max.y;
  place(/^ArchPersonalProjectPlant/, 3.65, projectTop, .46);
  place(/^ArchPersonal(TechnicalBook|BookSpine|BookBand)/, 3.72, projectTop, -.15);
  const library = bounds([part('ResearchLibraryShelf')]);
  place(/^(LibraryBook|BookSpine|BookGoldBand)/, .985, library.max.y, 2.64);
  place(/^ShelfFern/, -.52, library.max.y, 2.65);
  place(/^(ShelfGlobe|GlobeOrbit|GlobeBase)/, -1.28, library.max.y, 2.65);
  place(/^LibraryPothos(Pot|Soil|Stem|Leaf)/, -2.67, library.max.y, 2.65, .86);
  drapePlant(select(/^LibraryPothosVine/), select(/^LibraryPothosTrailingLeaf/), library, true);
  place(/^WallClock/, .105, 2.072, 2.886, .8);
  place(/^Topology(Card|Pin|Thread)/, .105, 1.651, 2.847, .74);
  const pegTop = bounds([part('PegboardShelf0')]).max.y;
  place(/^Pegboard(PlantPot|Leaf)/, -3.015, pegTop, 2.82, .82);
  place(/^Pegboard(Frame0|PrintPaper|PrintTitle|Sketch)$/, -2.776, pegTop, 2.836);
  const pegBottom = bounds([part('PegboardShelf1')]).max.y;
  place(/^Pegboard(Frame1|PrintPaper001|PrintTitle001|Sketch001)$/, -2.54, pegBottom, 2.836);
  part('LibraryWarmStrip').position.z = 2.68;
  hangLights(select(/^StringLightWire/), select(/^StringLightBulb/), library);
  root.updateMatrixWorld(true);
}

// Carry each stem out over the front lip before letting it hang down.
// Use the same curve for the leaves so they stay attached along its length.
function drapePlant(vines, leaves, shelf, backWall = false) {
  // Local coordinates are depth from the edge, height and lateral offset.
  const point = (depth, height, across) => backWall
    ? new Vector3(-2.67 + across, shelf.max.y + height, shelf.min.z + depth)
    : new Vector3(shelf.min.x + depth, shelf.max.y + height, -1.412 + across);
  const perVine = leaves.length / vines.length;
  vines.forEach((vine, i) => {
    const offset = (i - (vines.length - 1) / 2) * .084;
    const drop = [.172, .292, .235, .135][i];
    const path = new CatmullRomCurve3([
      point(backWall ? .19 : .15, backWall ? .16 : .121, offset * .38),
      point(.055, .128, offset),
      point(-.062, .063, offset),
      point(-.071, -drop * .46, offset + .012),
      point(-.064, -drop, offset - .009),
    ]);
    vine.geometry = new TubeGeometry(path, 24, .0025, 6, false);
    vine.position.setScalar(0);
    vine.scale.setScalar(1);
    for (let j = 0; j < perVine; ++j) {
      const leaf = leaves[i * perVine + j];
      const side = j % 2 ? 1 : -1;
      path.getPoint(.48 + .52 * j / (perVine - 1), leaf.position);
      leaf.position[backWall ? 'x' : 'z'] += side * .013;
      leaf.rotation.set(0, backWall ? 0 : Math.PI / 2, side * .65);
      leaf.scale.multiplyScalar((.39 + drop * .44) * (backWall ? .71 : 1));
    }
  });
}

// Suspend the cable in front of the brackets, leaving the artwork clear.
// Both ends meet the underside of the shelf. Bulbs share the cable nodes.
function hangLights(wires, bulbs, shelf) {
  function at(index) {
    const t = index / wires.length;
    return new Vector3(-2.345 + 4.38 * t, shelf.min.y - .004 - .23 * 4 * t * (1 - t), 2.62);
  }
  const up = new Vector3(0, 1, 0);
  wires.forEach(wire => {
    const i = Number(wire.name.slice('StringLightWire'.length));
    const start = at(i), end = at(i + 1);
    wire.geometry = new CylinderGeometry(.004, .004, start.distanceTo(end), 8);
    wire.position.lerpVectors(start, end, .5);
    wire.scale.setScalar(1);
    wire.quaternion.setFromUnitVectors(up, end.sub(start).normalize());
  });
  bulbs.forEach(bulb => {
    bulb.position.copy(at(Number(bulb.name.slice('StringLightBulb'.length))));
    bulb.position.y -= .034;
  });
}
