import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { TrackedDisposal } from './HeroSalonProps';

// Bake plaster variation, panel mouldings and leaf shadows into one wall map.
export function createSalonWall(track: TrackedDisposal) {
  const canvas = document.createElement('canvas');
  canvas.width = 3072;
  canvas.height = 1024;
  const c = canvas.getContext('2d')!;
  const wash = c.createLinearGradient(0, 0, 0, 1024);
  wash.addColorStop(0, '#24241b');
  wash.addColorStop(.48, '#56522c');
  wash.addColorStop(.94, '#403e25');
  wash.addColorStop(1, '#201f15');
  c.fillStyle = wash;
  c.fillRect(0, 0, 3072, 1024);
  for (const size of [16, 4, 1]) {
    const tile = document.createElement('canvas');
    tile.width = 256;
    tile.height = 256;
    const g = tile.getContext('2d')!;
    const pixels = g.createImageData(256, 256);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const v = Math.random() * 255;
      pixels.data[i] = pixels.data[i+1] = pixels.data[i+2] = v;
      pixels.data[i+3] = 255;
    }
    g.putImageData(pixels, 0, 0);
    c.globalAlpha = .04;
    for (let x = 0; x < 3072; x += size*256)
      for (let y = 0; y < 1024; y += size*256)
        c.drawImage(tile, x, y, size*256, size*256);
  }
  c.globalAlpha = 1;
  for (let x = 0; x < canvas.width; x += 256) {
    for (const inset of [8, 13]) {
      c.lineWidth = 2;
      c.strokeStyle = '#201d1255';
      c.strokeRect(x+inset, 48, 256-2*inset, 928-inset);
      c.strokeStyle = '#c8b57823';
      c.strokeRect(x+inset+2, 50, 256-2*inset, 928-inset);
    }
  }
  c.fillStyle = '#29281c';
  c.fillRect(0, 987, 3072, 37);
  c.fillStyle = '#817348';
  c.fillRect(0, 987, 3072, 3);
  c.filter = 'blur(9px)';
  c.fillStyle = '#080e0966';
  for (const center of [320, 766, 2420, 2800]) {
    c.beginPath();
    for (let i = 0; i < 24; i++) {
      const x = center + Math.sin(i*4)*140;
      const y = 160 + Math.cos(i*7)*100 + i*5;
      c.moveTo(x,y);
      c.ellipse(x, y, 57, 10, .7 + Math.sin(i)*.65, 0, 2*Math.PI);
    }
    c.fill();
  }
  const map = track.trackTex(new T.CanvasTexture(canvas));
  map.colorSpace = T.SRGBColorSpace;
  const wall = new T.Mesh(track.trackGeo(new T.PlaneGeometry(15, 5)),
    track.trackMat(new T.MeshBasicMaterial({map, toneMapped:false})));
  wall.position.set(-1, 2.48, -1.4);
  return wall;
}

export function createDisplayShelves(track: TrackedDisposal) {
  const group = new T.Group();
  const cube = track.trackGeo(new T.BoxGeometry());
  const cylinder = track.trackGeo(new T.CylinderGeometry(1,1,1,16));
  const towel = track.trackGeo(new RoundedBoxGeometry(.34,.105,.18,3,.04));
  const finish = (color:number) => track.trackMat(new T.MeshStandardMaterial({
    color, emissive:color, emissiveIntensity:.32, roughness:.6,
  }));
  const wood = finish(0x502e19), amber = finish(0x3f1907), cap = finish(0x181413);
  const ivory = finish(0xecd7af);
  const lamp = track.trackMat(new T.MeshBasicMaterial({color:0xffdda0, toneMapped:false}));
  const panel = document.createElement('canvas');
  panel.width = 256;
  panel.height = 160;
  const c = panel.getContext('2d')!;
  const glow = c.createRadialGradient(128,0,0,128,0,165);
  glow.addColorStop(0,'#ffc87f');
  glow.addColorStop(.42,'#784827');
  glow.addColorStop(1,'#22140d');
  c.fillStyle = glow;
  c.fillRect(0,0,256,160);
  const map = track.trackTex(new T.CanvasTexture(panel));
  map.colorSpace = T.SRGBColorSpace;
  const backing = track.trackMat(new T.MeshBasicMaterial({map, toneMapped:false}));
  function part(mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=cube) {
    const mesh = new T.Mesh(geo,mat);
    mesh.position.set(x,y,z);
    mesh.scale.set(w,h,d);
    group.add(mesh);
  }
  for (const y of [0,.82]) {
    part(backing,0,y+.32,0,1,.64,.01);
    for (const x of [-.51,.51]) part(wood,x,y+.32,.1,.045,.68,.22);
    for (const dy of [0,.65]) part(wood,0,y+dy,.1,1.06,.05,.22);
    part(lamp,0,y+.621,.15,.89,.012,.02);
    for (const dy of [.08,.19]) part(ivory,.25,y+dy,.12,1,1,1,towel);
    for (const x of [-.34,-.12]) {
      const h = x < -.2 ? .29 : y ? .20 : .11;
      part(amber,x,y+.03+h/2,.12,.073,h,.073,cylinder);
      part(ivory,x,y+.025+h*.42,.12,.074,h*.44,.074,cylinder);
      part(cap,x,y+.06+h,.12,.042,.06,.042,cylinder);
      if (h>.25) part(cap,x+.02,y+h+.1,.12,.1,.018,.026);
    }
  }
  return group;
}
