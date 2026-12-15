// Both the blades and the terrain sample the same world-space paint. Lines
// stay in place as the player cuts, as grass LOD changes, and under snowfall.
const turfTint=[
 '1.,1.,1.', '.78,1.14,.96', '1.,1.03,1.04', '1.51,.96,.69',
 '1.28,1.12,.78', '.86,1.08,1.05', '.72,.96,1.12', '1.04,1.08,.83'
][tour]
const turfArt=`
vec3 fieldColour(vec3 value,vec2 at){
 vec2 q=abs(at);
 vec3 colour=value*vec3(${turfTint});
 ${tour===1?`
 float outer=max(q.x-21.,q.y-32.);
 float goal=max(q.x-9.,abs(q.y-27.)-5.);
 float ring=abs(length(q)-7.4);
 float mark=min(min(abs(outer),abs(goal)),min(ring,max(q.y,q.x-21.)));
 float stripe=smoothstep(-.09,.09,cos(at.y*.79));
 colour*=.83+.28*stripe;
 colour=mix(colour,vec3(.84,.91,.77),1.-smoothstep(.084,.18,mark));`:tour===5?`
 float stripe=max(abs(q.x-11.)-.15,q.y-87.);
 float centre=max(q.x-.23,abs(mod(at.y+4.,8.)-4.)-2.);
 float threshold=max(abs(mod(q.x,1.6)-.8)-.39,abs(q.y-79.)-5.);
 float mark=min(stripe,max(q.x-10.,min(threshold,centre)));
 colour*=mix(1.,.69,1.-smoothstep(11.2,11.6,q.x));
 colour=mix(colour,vec3(.79,.82,.74),1.-smoothstep(.0,.074,mark));`:''}
 return colour;
}
`
