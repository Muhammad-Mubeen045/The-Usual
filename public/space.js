export const seats = [[600,780],[338,685],[405,512],[600,467],[802,512],[862,685]];
export const clamp = (n,a,b)=> Math.min(b,Math.max(a,n));
export const palettes = ['#ff885c','#6fcfb2','#b69afd','#e3b14a','#87b8ff','#e681ab'];
export function bound(x,y) {
  x=clamp(x,235,965); y=clamp(y,455,852);
  const dx=(x-600)/201, dy=(y-628)/108, radius=Math.hypot(dx,dy);
  if(radius<1) {
    const a=Math.atan2(dy,dx);
    x=600+201*Math.cos(a); y=628+108*Math.sin(a);
  }
  return {x:Math.round(x),y:Math.round(y)};
}
