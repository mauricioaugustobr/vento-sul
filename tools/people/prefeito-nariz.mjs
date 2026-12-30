// Sculpt in registered portrait millimetres, y downward, z toward the viewer.
// Keep the face grid continuous across the wings. The UV stays on the
// original row even where the surface curls up inside the nostril.
const bell = (u,v=0) => Math.exp(-u*u-v*v);
const fade = t => { t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };

function aperture(a,y){
  // Oblique ovals under the alae. The inner corners sit slightly lower.
  const u=(a-11.8)/5.1, v=(y-295.7+.25*(a-11.8))/2.95;
  return u*u+v*v;
}

export function nariz(x,y,z,front){
  const a=Math.abs(x);
  if(!front || y<=229 || y>=323 || a>=45) return [x,y,z];
  const w=front*fade((y-229)/14)*fade((323-y)/14)*fade((45-a)/8);
  const bridge=-2.4*bell((a-10.5)/5.7,(y-268)/22)
    -.85*bell((a-7.3)/4.3,(y-249)/11);
  // A rounded tip rises above two smaller lateral domes, with a shallow
  // groove at the junction of each wing and the cartilage of the tip.
  const tip=.95*bell(x/7.5,(y-289)/7.4)-5.6*bell((a-10.6)/4.7,(y-287)/10);
  const wing=-3.7*bell((a-16)/7.8,(y-292)/10)
    +1.8*bell((a-17.6)/3.8,(y-289)/6.5)
    -2.8*bell((a-22)/3.5,(y-289)/8);
  const d=aperture(a,y), hollow=bell(d/.94), rim=bell((d-1.63)/.94);
  const dome=1.5*bell((a-13)/7,(y-292)/6.5);
  const septum=1.4*bell(x/3.9,(y-299)/5.2);
  const fold=a-23.5-.45*(y-293);
  const cheek=(-1.8*bell(fold/3.2)+1.15*bell((fold-5)/5))*bell((y-300)/13);
  // Carve both up and back so the openings face down as well as forward.
  return [x,y+w*(.5*rim+.86*septum+dome-3.75*hollow),
    z+w*(bridge+tip+wing+cheek+septum+.92*rim-5.25*hollow)];
}

export function narizAO(x,y,z,front){
  const a=Math.abs(x);
  if(!front || z<1120 || a>=35 || y<268 || y>312) return 1;
  const d=aperture(a,y);
  return 1-front*(.66*bell(d/1.1)+.12*bell((a-22)/3.9,(y-290)/8));
}
