import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Line,
  LineBasicMaterial, Mesh, MeshBasicMaterial, Vector3 } from 'three';

// A small ivy sprig hangs just beyond the upper outside corner of the window.
// Tapered leaves fold around a raised midrib and share one geometry.
function makeLeaf() {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute([
    0,0,0, 0,-.28,-.32, .12,-.43,0, 0,-.28,.32,
    0,-.63,-.22, 0,-.63,.22, 0,-1,0,
  ],3));
  geometry.setIndex([0,1,2, 0,2,3, 1,4,2, 2,4,6, 2,6,5, 2,5,3]);
  geometry.setAttribute('color',new Float32BufferAttribute(
    [0x67847a,0x29473c,0x53736b,0x49655c,0x203c35,0x36564d,0x1f3a32]
      .flatMap(value=>new Color(value).toArray()),3));
  return geometry;
}

export function createIvy(bounds) {
  const root = new Group();
  const leaf = makeLeaf();
  const material = new MeshBasicMaterial({vertexColors:true,side:DoubleSide,toneMapped:false});
  const stem = new LineBasicMaterial({color:0x465f53,toneMapped:false});
  for (const [i,count] of [5,8,4].entries()) {
    const branch = new Group();
    branch.position.set(bounds.min.x-.08,bounds.max.y-.025,bounds.max.z-.22-i*.103);
    const points=[new Vector3()];
    for(let j=0;j<count;j++){
      const point=new Vector3(.008*Math.sin(j),-.048*(j+1),.018*Math.sin(i+j*.84));
      points.push(point);
      const blade=new Mesh(leaf,material);
      blade.position.copy(point);
      blade.rotation.set((j%2 ? -1 : 1)*(.7+.12*Math.sin(i+j)),.46+.19*Math.cos(j),.18);
      blade.scale.setScalar(.10-.004*j);
      branch.add(blade);
    }
    branch.add(new Line(new BufferGeometry().setFromPoints(points),stem));
    root.add(branch);
  }
  // Advance only while the room is already repainting. No background RAF.
  let time=0;
  return { root, step(dt,moving,reduced){
    if (moving && !reduced && dt < 1/30) time += dt;
    root.children.forEach((branch,i)=>{
      branch.rotation.x = reduced ? 0 : .039*Math.sin(1.9*time+i*.75);
      branch.rotation.z = reduced ? 0 : .022*Math.sin(2.5*time+i);
    });
  }};
}
