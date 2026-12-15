// Input normalization and easing are shared by mouse, trackpad and buttons.
export function zoomDistance(distance, delta, deltaMode, min, max) {
  const units = deltaMode === 1 ? 16 : deltaMode === 2 ? 300 : 1;
  const pixels = Math.max(-140, Math.min(140, delta * units));
  return Math.max(min, Math.min(max, distance * Math.exp(pixels * 0.001)));
}

export function motionProgress(now, start, duration) {
  const t = Math.max(0, Math.min(1, (now - start) / Math.max(1, duration)));
  // Zero velocity AND acceleration at each end: no sudden start or stop.
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function responseAt(rate, dt) {
  return 1 - Math.exp(-rate * Math.max(0, dt));
}

// Analytic critically damped response: smooth acceleration without a bouncy
// spring, and the same settling time at different display refresh rates.
export function dampAxis(value, velocity, target, dt, frequency = 8) {
  const elapsed = Math.max(0, dt);
  const change = value - target;
  const decay = Math.exp(-frequency * elapsed);
  const travel = (velocity + frequency * change) * elapsed;
  return {
    value: target + (change + travel) * decay,
    velocity: (velocity - frequency * travel) * decay,
  };
}

// A roughly 125 ms tracking lag for a moving target, while retaining zero
// initial velocity and the same response at different display refresh rates.
export function dampLook(value, velocity, target, dt) {
  return dampAxis(value, velocity, target, dt, 16);
}

export function roomLookAngles(x, y) {
  const horizontal = Math.max(-1, Math.min(1, x));
  const vertical = Math.max(-1, Math.min(1, y));
  return {
    // Precise around the computer; a complete side-wall sweep at the edges.
    yaw: -(horizontal * 0.55 + horizontal ** 3 * 0.45) * Math.PI * 80 / 180,
    pitch: vertical * (vertical >= 0 ? 0.40 : 0.68),
  };
}

// Ignore tiny resting-hand motion, blending smoothly out of the center.
// Unlike a hard threshold, the response has zero slope at the dead-zone edge.
export function followInput(value, deadZone = .025) {
  const magnitude = Math.min(1, Math.abs(value));
  if (magnitude <= deadZone) return 0;
  const t = (magnitude - deadZone) / (1 - deadZone);
  return Math.sign(value) * 1.04 * t * t / (t + .04);
}

// Normalize against the canvas, with a quiet center and restrained vertical
// travel so following the pointer keeps the seated room composition intact.
export function pointerLook(clientX, clientY, rect) {
  return {
    x: followInput((clientX - rect.left) / Math.max(1, rect.width) * 2 - 1),
    y: followInput(1 - (clientY - rect.top) / Math.max(1, rect.height) * 2) * .25,
  };
}

// Reveal the desktop while the last part of the camera move is still visible.
// Reversing halfway through must start at the exact opacity on screen.
export function desktopReveal(progress, from, to) {
  const phase = to === 1 ? (progress - .60) / .40 : progress / .42;
  const t = Math.min(1, Math.max(0, phase));
  return from + (to - from) * t * t * (3 - 2 * t);
}

// A shifted lens can frame the monitor head-on from the seated position.
// Shift is expressed as a fraction of the half-frame at unit magnification.
export function screenLens(eye, centre, size, fov, aspect) {
  const depth = centre.z - eye.z;
  const halfHeight = depth * Math.tan(fov * Math.PI / 360);
  const halfWidth = halfHeight * aspect;
  return {
    zoom: Math.max(1, Math.min(2 * halfHeight / size.y, 2 * halfWidth / size.x) * .94),
    shiftX: (eye.x - centre.x) / halfWidth,
    shiftY: (centre.y - eye.y) / halfHeight,
  };
}

// A second swipe starts at the current view even when the finger lands near
// an edge. Keep the same angular bounds as desktop pointer-following.
export function dragLook(origin, x, y, bounds) {
  const clamp = (v, limit) => Math.max(-limit,Math.min(limit,v));
  return {
    x: clamp(origin.lookX + 1.65*(x-origin.x)/Math.max(1,bounds.width),1),
    y: clamp(origin.lookY - .58*(y-origin.y)/Math.max(1,bounds.height),.25),
  };
}
