import { FramebufferTexture, LinearFilter, Mesh, PerspectiveCamera, PlaneGeometry,
  Scene, ShaderMaterial, Vector2, Vector3 } from 'three';

// A turn at a fixed eye position only changes the direction of each ray.
// Store the six directions after MSAA and tone mapping. The 1% border keeps
// bilinear samples inside their own face, including on the diagonal seams.
const faces = [
  ['east', 1,0,0], ['west',-1,0,0], ['upward',0,1,0],
  ['downward',0,-1,0], ['front',0,0,1], ['rear',0,0,-1],
];
export function faceResolution(coarse, width, height) {
  return coarse ? 1280 : Math.min(2304, Math.max(2048, Math.ceil(Math.max(width,height)/256)*256));
}

export async function captureSeat(renderer, eye, coarse, draw, onProgress) {
  const size = renderer.getSize(new Vector2());
  const ratio = renderer.getPixelRatio();
  const n = faceResolution(coarse, size.x*ratio, size.y*ratio);
  if (n > renderer.capabilities.maxTextureSize) return null;
  const cam = new PerspectiveCamera(2*Math.atan(1.01)*180/Math.PI,1,eye.near,eye.far);
  const origin = eye.position.clone();
  cam.position.copy(origin);
  const uniforms = { inverseProjection: {value: eye.projectionMatrixInverse}, viewToWorld: {value: eye.matrixWorld} };
  const textures = [];
  const gl = renderer.getContext?.();
  try {
    renderer.setDrawingBufferSize(n,n,1);
    for (const [name,x,y,z] of faces) {
      cam.up.set(0, y ? 0 : 1, -y);
      cam.lookAt(new Vector3(x,y,z).add(origin));
      cam.updateMatrixWorld(true);
      // A resize or GPU limit during loading must never leave a black face.
      if (gl && (gl.drawingBufferWidth !== n || gl.drawingBufferHeight !== n)) {
        throw new Error('Drawing buffer size changed');
      }
      draw(cam,n,n);
      const frame = new FramebufferTexture(n,n);
      textures.push(frame);
      frame.minFilter = frame.magFilter = LinearFilter;
      renderer.copyFramebufferToTexture(frame);
      if (gl && gl.getError() !== gl.NO_ERROR) throw new Error('View texture unavailable');
      uniforms[name] = {value:frame};
      onProgress(textures.length / faces.length);
      await new Promise(resolve=>setTimeout(resolve,0));
    }
  } catch (error) {
    textures.forEach(t=>t.dispose());
    console.warn('Using direct room rendering', error);
    return null;
  } finally {
    renderer.setDrawingBufferSize(size.x,size.y,ratio);
  }
  const mat = new ShaderMaterial({
    uniforms, depthTest:false, depthWrite:false, toneMapped:false,
    vertexShader:`
      uniform mat4 inverseProjection, viewToWorld;
      varying vec3 ray;
      void main(){
        gl_Position = vec4(position.xy,0.,1.);
        ray = mat3(viewToWorld)*(inverseProjection*gl_Position).xyz;
      }`,
    fragmentShader:`
      varying vec3 ray;
      uniform sampler2D east, west, upward, downward, front, rear;
      void main(){
        vec3 a=abs(ray);
        vec3 r=ray*(0.5/1.01)/max(a.x,max(a.y,a.z));
        if(a.x>=max(a.y,a.z)){
          gl_FragColor=ray.x>0.?texture2D(east,.5+r.zy):texture2D(west,.5+vec2(-r.z,r.y));
        } else if(a.y>=a.z){
          gl_FragColor=ray.y>0.?texture2D(upward,.5+vec2(r.x,-r.z)):texture2D(downward,.5+r.xz);
        } else {
          gl_FragColor=ray.z>0.?texture2D(front,.5+vec2(-r.x,r.y)):texture2D(rear,.5+r.xy);
        }
      }`,
  });
  const screen = new Mesh(new PlaneGeometry(2,2),mat);
  screen.frustumCulled=false;
  screen.renderOrder=-1;
  const scene = new Scene();
  scene.add(screen);
  return {
    matches: camera=>camera.position.distanceToSquared(origin)<1e-12,
    render(camera) {
      uniforms.inverseProjection.value = camera.projectionMatrixInverse;
      uniforms.viewToWorld.value = camera.matrixWorld;
      renderer.render(scene,camera);
    }
  };
}
