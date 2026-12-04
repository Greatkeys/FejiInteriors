const faces = [
  [[0,3,2,1], [0,-1,0], .76], [[4,5,6,7], [0,1,0], 1.09],
  [[0,1,5,4], [0,0,-1], .77], [[3,7,6,2], [0,0,1], .97],
  [[0,4,7,3], [-1,0,0], .81], [[1,2,6,5], [1,0,0], .9]
];
function shade(hex, light) {
  const value = parseInt(hex.slice(1), 16);
  return 'rgb(' + [16,8,0].map(shift => Math.min(255, (value >> shift & 255) * light | 0)).join(',') + ')';
}
export function render(canvas, design, view) {
  const ctx = canvas.getContext('2d');
  const {width, height} = canvas;
  const {yaw, pitch, zoom} = view;
  const c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const scale = width * zoom / 11;
  const polygons = [];
  function project([x,y,z]) {
    const horizontal = x*c - z*s;
    const depth = x*s + z*c;
    return [width/2 + horizontal*scale, height*.53 - (y*cp - depth*sp)*scale, y*sp + depth*cp];
  }
  function box(x,y,z,w,h,d,color) {
    const a=x-w/2,b=x+w/2,j=z-d/2,k=z+d/2;
    const vertices = [[a,y,j],[b,y,j],[b,y,k],[a,y,k],[a,y+h,j],[b,y+h,j],[b,y+h,k],[a,y+h,k]].map(project);
    for (const [indexes, normal, light] of faces) {
      if (normal[0]*s*cp + normal[1]*sp + normal[2]*c*cp <= 0) continue;
      const points = indexes.map(i => vertices[i]);
      polygons.push({points, depth: points.reduce((sum, p) => sum + p[2], 0)/4, fill:shade(color,light)});
    }
  }
  const w=design.width,d=design.depth;
  ctx.clearRect(0,0,width,height);
  function paint() {
    polygons.sort((a,b) => a.depth-b.depth);
    for (const {points,fill} of polygons) {
      ctx.beginPath();
      for (const [index,[x,y]] of points.entries()) index ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
      ctx.closePath();
      ctx.fillStyle=fill;
      ctx.fill();
      ctx.strokeStyle=fill;
      ctx.stroke();
    }
    polygons.length=0;
  }
  box(0,-1.05,0,w,.16,d,design.floor);
  paint();
  const backZ=-Math.sign(c)*d/2;
  box(0,-.89,backZ,w,2.55,.1,design.wall);
  box(-Math.sign(s)*w/2,-.89,0,.1,2.55,d,design.wall);
  box(0,.16,backZ + Math.sign(c)*.07,1.4,1.1,.045,'#f5e9d2');
  box(0,.21,backZ + Math.sign(c)*.10,1.26,1,.025,'#a9b7ac');
  box(0,.2,backZ + Math.sign(c)*.12,.055,1.02,.02,'#f5e9d2');
  paint();
  box(0,-.885,.2,3.16,.026,2.65,design.rug);
  paint();
  const sofaZ = design.layout === 'Open plan' ? -1.33 : -.94;
  function seat(x,z,span,color,reverse=false) {
    const back = reverse ? .35 : -.35;
    box(x,-.85,z,span,.13,.81,'#533a2c');
    box(x,-.72,z,span,.30,.84,color);
    box(x,-.42,z+back,span,.43,.19,color);
    for (const side of [-1,1]) box(x+side*(span/2-.08),-.43,z,.16,.23,.79,color);
  }
  if (design.sofa !== 'None') seat(-.16,sofaZ,2.39,design.fabric);
  if (design.sofa === 'Sectional') box(-1.02,-.73,sofaZ+.74,.68,.31,.81,design.fabric);
  if (design.chair !== 'None') seat(design.layout === 'Open plan' ? 1.35 : .88,1.23,.82,'#d5bb98',true);
  if (design.chair === 'Accent pair') seat(-.94,1.23,.82,'#d5bb98',true);
  if (design.table !== 'None') {
    const material=design.table === 'Walnut' ? '#80563e' : '#b8aa97';
    for (const x of [-.47,.47]) for (const z of [.06,.52]) box(x,-.85,z,.09,.29,.09,material);
    box(0,-.56,.29,1.2,.12,.65,material);
    box(.22,-.44,.31,.26,.05,.19,'#62684c');
  }
  box(-w/2+.37,-.88,d/2-.44,.34,.39,.34,'#a5674a');
  box(-w/2+.37,-.49,d/2-.44,.08,.68,.08,'#647458');
  box(-w/2+.37,-.16,d/2-.44,.58,.42,.49,'#657b53');
  paint();
}
