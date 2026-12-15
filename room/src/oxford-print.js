import { Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader } from 'three';
import printUrl from './assets/oxford.svg?url';

// Leave the wooden frame and degree plaque in place. Load the print before
// the seated view is captured, retaining the original relief if loading fails.
export async function hangOxfordPrint(root) {
  const mat = root.getObjectByName('ArchPersonalResearchMat');
  if (!mat) return;
  let map;
  try {
    map = await new TextureLoader().loadAsync(printUrl);
  } catch (error) {
    console.warn('Keeping the original Oxford display', error);
    return;
  }
  map.colorSpace = SRGBColorSpace;
  const material = new MeshBasicMaterial({map, toneMapped: false, color: 0xece6df});
  material.name = 'Oxford Print';
  const print = new Mesh(new PlaneGeometry(1.216, 1.246), material);
  print.name = 'OxfordResearchPrint';
  print.rotation.y = -Math.PI / 2;
  print.position.copy(mat.position);
  print.position.x -= .013;
  const relief = /^ArchPersonal(Oxford|OxfordDiscipline|Interconnect|NetworkSpoke|NetworkNode|ComputeChip|AI|ResearchTitle|ResearchFields)\d*$/;
  root.remove(...root.children.filter(o => relief.test(o.name)));
  root.add(print);
}
