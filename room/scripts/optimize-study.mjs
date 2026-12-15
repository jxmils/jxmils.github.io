// Derive the browser asset from the existing verified Blender export. Preserve
// every named interaction, transform and material, including the original GLB.
import {NodeIO,PropertyType} from '@gltf-transform/core';
import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';
import {simplifyPrimitive,prune,reorder} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {readFile,writeFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import sharp from 'sharp';
await Promise.all([MeshoptDecoder.ready,MeshoptEncoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});
const src=new URL('../src/assets/room.glb',import.meta.url);
const doc=await io.readBinary(await readFile(src));
const names=doc.getRoot().listNodes().map(n=>n.getName()).sort();
// The dome is across the courtyard. Its CAD export splits every hard
// edge, so allow seam collapses there while protecting the study itself.
const facade = {simplify: (index, pos, stride, limit, error) =>
  MeshoptSimplifier.simplify(index, pos, stride, limit, error, ['Permissive'])};
let before=0,after=0;
for(const mesh of doc.getRoot().listMeshes()){
  for(const p of mesh.listPrimitives()){
    const n=p.getIndices()?.getCount()||0;
    before+=n;
    const material=p.getMaterial()?.getName()||'';
    if(n>3000 && !/Odysseus|Monitor|Heritage|OakTree/.test(material)){
      const far=/Radcam|Exterior|College/.test(material);
      simplifyPrimitive(p,{simplifier:/RadcamLead|RadcamStone/.test(material) ? facade : MeshoptSimplifier, ratio: far ? .24 : .57, error: far ? .001 : .0007});
    }
    after+=p.getIndices()?.getCount()||0;
  }
}
for(const tex of doc.getRoot().listTextures()){
  const image=tex.getImage();
  if(!image||image.length<75000||/topolog|normal|engraving/i.test(tex.getName()))continue;
  const compressed=await sharp(image).webp({quality:87,alphaQuality:98,effort:5}).toBuffer();
  if(compressed.length<image.length)tex.setImage(compressed).setMimeType('image/webp');
}
await doc.transform(prune({propertyTypes:[PropertyType.ACCESSOR]}),reorder({encoder:MeshoptEncoder}));
doc.createExtension(EXTMeshoptCompression).setRequired(true);
const out=await io.writeBinary(doc);
const check=await io.readBinary(out);
if(JSON.stringify(names)!==JSON.stringify(check.getRoot().listNodes().map(n=>n.getName()).sort()))throw Error('Scene hierarchy changed');
console.log({before:before/3,after:after/3,raw:out.length,gzip:gzipSync(out,{level:9}).length});
await writeFile(new URL('../src/assets/study.glb',import.meta.url),out);
