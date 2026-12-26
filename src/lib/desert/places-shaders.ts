// The three places between the projects, as the graphics card draws them: solid shapes, seen from a little above and
// lit by the sun of the hour, then rubbed on in the same pastel as the dunes. What moves in them is set from outside:
// the lantern on the stair by climber.ts, and the roofs of the market by roofs.ts.
import { PITCH, STAIR, type PlaceName } from "./way";

const f = (v: number) => (Number.isInteger(v) ? `${v}.` : `${v}`);

const START = `#version 300 es
precision highp float;
precision highp int;
out vec4 o;
`;

const SHAPES = `
uniform vec2 uSize; uniform float uScale, uPx, uEdge, uNight; uniform vec2 uAt; uniform vec3 uLight;
uniform vec3 uHazeTop, uHaze, uCream, uPeach, uCoral, uDeep, uViolet, uRose;
uniform vec3 uSun; // the sun's (or the moon's) colour
const float PI=3.14159265;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+1.)*.15; }

// Shapes, as the distance to them.
float box(vec3 p, vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.); }
float box2(vec2 p, vec2 b){ vec2 q=abs(p)-b; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float stick(vec3 p, vec3 a, vec3 b, float r){ vec3 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r; }
float cyl(vec3 p, float r, float h){ vec2 d=vec2(length(p.xz)-r,abs(p.y)-h); return min(max(d.x,d.y),0.)+length(max(d,0.)); }
float cone(vec3 p, float r, float h){ float q=length(p.xz); vec2 n=normalize(vec2(h,r)); return max(dot(vec2(q-r,p.y),n),-p.y); }
vec3 turn(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z,p.y,c*p.z-s*p.x); }
vec2 near(vec2 a, vec2 b){ return a.x<b.x?a:b; }
`;

/** Finding what a ray meets, and what the light is kept from. */
const LOOKING = `
// Someone who is not drawn here, but does keep the light off things.
#ifndef SOMEONE
#define SOMEONE(p) 1e3
#endif
const float PITCH=${f(PITCH)};
const vec3 INTO=vec3(0.,-sin(PITCH),cos(PITCH)), UP=vec3(0.,cos(PITCH),sin(PITCH));
float land(vec2 q){ return (fbm(q*.07+3.)-.5)*.9; }
vec3 normal(vec3 p){ vec2 e=vec2(.02,0.); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
float march(vec3 ro, vec3 rd, float far, out float m){ float t=0.; m=-1.;
  for(int i=0;i<150;i++){ vec2 d=map(ro+rd*t); if(d.x<.012){ m=d.y; return t; } t+=d.x*SAFE; if(t>far) break; } return -1.; }
float shadow(vec3 p){ float s=1., t=.15;
  for(int i=0;i<70;i++){ vec3 q=p+uLight*t; float d=min(map(q).x,SOMEONE(q)); if(d<.01) return 0.; s=min(s,9.*d/t); t+=max(d*SAFE,.06); if(t>60.) break; } return clamp(s,0.,1.); }
`;

const PASTEL = `
float grit, grain;
// Pastel: the light side of a colour, a rose edge where they meet, and blue and violet in the shade.
vec3 pastel(vec3 base, float tone, float t){
  vec3 warm=mix(mix(base,uCream,.34),base,smoothstep(0.,.5,t+grain*.24)); warm=mix(warm,mix(base,uCoral,.35),smoothstep(.4,1.05,t+grain*.3));
  vec3 cool=mix(mix(uDeep,base,.16),mix(uViolet,base,.24),smoothstep(0.,.9,t+grain*.35));
  return mix(cool,mix(mix(uRose,base,.45),warm,smoothstep(.34,.66,tone)),smoothstep(.2,.46,tone));
}
vec3 sand(vec3 q, float sh){
  float e=.6; vec3 n=normalize(vec3(land(q.xz)-land(q.xz+vec2(e,0.)),e,land(q.xz)-land(q.xz+vec2(0.,e))));
  float tone=clamp((dot(n,uLight)*mix(.18,1.,sh)-.05)*1.7,0.,1.)+grain*.2;
  float ripple=sin(q.z*2.6+fbm(q.xz*.16)*7.)*smoothstep(.42,.62,fbm(q.xz*.09+4.));
  vec3 c=mix(uCoral,uPeach,smoothstep(.25,.85,tone*.6+.2+grain*.35+noise(q.xz*.22)*.4)); c=mix(c,uCream,smoothstep(.55,.8,fbm(q.xz*.11+8.)+grain*.2)*.4);
  c=mix(mix(uViolet,uPeach,.12),c,smoothstep(.16,.42,tone));
  c=mix(c,uViolet,max(0.,ripple)*.12); c=mix(c,uCream,max(0.,-ripple)*.12);
  return c+grain*.07;
}
`;

const COLOUR = `
vec3 colour(vec3 p, vec3 n, float m, float sh){
  float lit=dot(n,uLight)*mix(.12,1.,sh);
  float tone=clamp((lit-.03)*1.55,0.,1.)+grain*.2;
  vec3 c=paint(p,n,m,tone);
  return c+glow(p,n,m)+grain*.07;
}
`;

const DRAW = `
void main(){
  vec2 P=vec2(gl_FragCoord.x/uScale,uSize.y-gl_FragCoord.y/uScale);
  grit=hash(floor(gl_FragCoord.xy*.62)+.5); grain=grit*.6+hash(floor(gl_FragCoord.xy*.36)+3.5)*.4-.5;
  vec2 s=vec2(P.x-uAt.x,uAt.y-P.y)/uPx;
  vec3 ro=vec3(s.x,0.,0.)+UP*s.y-INTO*60., rd=INTO;
  float m, t=march(ro,rd,120.,m);
  // The ground, and how far the drawing runs before it crumbles into the paper.
  float g=-ro.y/rd.y; vec3 q=ro+rd*g;
  float body=ground(q)+(noise(P*.02)-.5)*.55;
  float side=uEdge>0.?min(P.x,uSize.x-P.x)/uEdge-.25:1.2; body=min(body,side+(noise(P*.02+9.)-.5)*.5);
  float cover; vec3 c;
  if(t>0.&&t<g+.01){ vec3 p=ro+rd*t, n=normal(p); c=colour(p,n,m,shadow(p+n*.03)); cover=1.; }
  else { c=bare(q,P); cover=smoothstep(.02,.62,body+grain*.75); }
  float al=clamp(cover,0.,1.)*(.965+grain*.07)*mix(.76,1.,smoothstep(0.,.3,noise(gl_FragCoord.xy*.5)*.6+grit*.4));
  o=vec4(clamp(c,0.,1.)*al,al);
}`;

/** Dry ground everywhere. */
const DRY = `
vec3 bare(vec3 q, vec2 P){ return sand(q,shadow(q+vec3(0.,.04,0.)))+glow(q,vec3(0.,1.,0.),0.); }
`;

/** AIVA: a court of instruments after the Jantar Mantar in Jaipur, buildings made to measure by. */
const DIAL = { shapes: `
#define SAFE .85
uniform vec3 uWall, uTrim;
uniform vec4 uLamp;  // the lantern on the stair, in the stair's own measure, and how brightly it burns
uniform vec4 uWho;   // where whoever carries it has their feet, and how clearly they can be seen
uniform float uTall;
const float YAW=${f(STAIR.turn)}, RISE=${f(STAIR.rise)}, TOP=${f(STAIR.top)}, RUN=${f(STAIR.run)};
const vec3 FOOT=vec3(${STAIR.foot.map(f).join()});
float arch(vec2 q, float r, float h){ return min(box2(q-vec2(0.,h*.5),vec2(r,h*.5)),length(q-vec2(0.,h))-r); }
// Steps going up to the right, RUN wide and RUN*RISE high.
float steps(vec2 q){ float k=floor(q.x/RUN), d=1e3;
  for(float i=-1.;i<2.;i++){ float j=clamp(k+i,0.,TOP/RUN-1.); vec2 e=vec2(j*RUN-q.x,q.y-(j+1.)*RUN*RISE); d=min(d,length(max(e,0.))+min(max(e.x,e.y),0.)); }
  return d; }
vec2 map(vec3 P0){
  vec3 p=turn(P0-FOOT,YAW); // x along the stair, z across it
  float w=abs(p.z), x=p.x, HEAD=TOP*RISE;
  // The great stair: a wall that climbs, with steps between two low parapets, and a landing at its head.
  float line=(p.y-clamp(x,0.,TOP)*RISE-.6)*.88;
  float body=max(max(w-2.1,-x),x-TOP-8.);
  float d=max(body,min(steps(vec2(x,p.y)),max(line,1.6-w)));
  float holes=min(min(arch(vec2(x-12.4,p.y),1.1,2.5),arch(vec2(x-17.2,p.y),1.25,4.5)),min(arch(vec2(x-22.2,p.y),1.4,6.8),arch(vec2(x-28.4,p.y),1.55,9.)));
  vec2 r=vec2(max(d,-holes),1.);
  // The quadrants its shadow is read on, sweeping up on both sides.
  float R=10.5, o_=w-2.1, qx=abs(x-15.)-2.2, far=length(vec2(o_,p.y-R-.4));
  float band=max(max(qx,max(-o_,o_-R+.35)),max(p.z>0.?p.y-9.2:p.y-5.2,max(R-far,far-R-1.1)));
  r=near(r,vec2(band*.95,3.));
  // A pavilion on the landing.
  vec3 c=p-vec3(TOP+5.2,HEAD,0.);
  float post=max(length(vec2(abs(c.x)-1.65,w-1.6))-.21,abs(c.y-1.5)-1.6);
  float dome=max(length(c-vec3(0.,3.35,0.))-1.95,3.3-c.y);
  r=near(r,vec2(post,2.)); r=near(r,vec2(min(min(dome,cyl(c-vec3(0.,3.25,0.),2.7,.17)),stick(c,vec3(0.,5.,0.),vec3(0.,6.3,0.),.1)),4.));
  // A dial leaning in the sand, and three small gnomons in a row.
  vec3 e=turn(P0-vec3(-27.5,3.3,-3.),-.35); e.yz=mat2(cos(.5),-sin(.5),sin(.5),cos(.5))*e.yz;
  r=near(r,vec2(cyl(e.xzy,4.1,.45),5.)); r=near(r,vec2(stick(e,vec3(0.),vec3(0.,0.,-2.9),.14),4.));
  for(int i=0;i<3;i++){ float k=float(i); vec3 h=turn(P0-vec3(20.5+k*4.7,0.,-4.2-k*.5),-.5);
    float hh=2.1+k*.75, s=max(max(abs(h.z)-.6,-h.x-1.6),(h.y+(h.x+1.6)*hh*.33-hh)*.95); r=near(r,vec2(max(s,-h.y),6.)); }
  return r;
}
float someone(vec3 p){ if(uWho.w<.01) return 1e3; vec3 q=p-uWho.xyz; float k=clamp(q.y/uTall,0.,1.);
  return max(length(q-vec3(0.,k*uTall,0.))-mix(.72,.42,k),0.)+(1.-uWho.w)*3.; }
#define SOMEONE(p) someone(p)
float ground(vec3 q){
  vec3 p=turn(q-FOOT,YAW); float foot=box2(p.xz-vec2(17.,1.),vec2(18.,6.));
  vec2 e=(q.xz-vec2(0.,-2.5))/vec2(38.,11.5); return max((1.-length(e))*2.1,1.-foot/6.5);
}
`, paint: `
vec3 paint(vec3 p, vec3 n, float m, float tone){
  float h=clamp(1.-p.y/17.,0.,1.);
  if(m<1.5) return pastel(uWall,tone,h*.85);
  if(m<2.5) return pastel(uTrim,tone,.3);
  if(m<3.5){ vec3 q=turn(p-FOOT,YAW); float a=atan(abs(q.z)-2.1,10.9-q.y), l=smoothstep(.40,.47,abs(fract(a*7.64)-.5))*step(length(vec2(abs(q.z)-2.1,q.y-10.9)),10.7)*step(abs(q.x-15.),1.7);
    return mix(pastel(uTrim,tone,p.y/12.),uViolet,l*.6); }
  if(m<4.5) return pastel(mix(uCream,uTrim,.4),tone,.6-n.y*.5);
  if(m<5.5){ vec3 e=turn(p-vec3(-27.5,3.3,-3.),-.35); e.yz=mat2(cos(.5),-sin(.5),sin(.5),cos(.5))*e.yz; float a=atan(e.y,e.x)/PI*12., r=length(e.xy);
    float tick=smoothstep(.40,.46,abs(fract(a)-.5))*step(2.8,r)*step(r,3.7)+smoothstep(.12,.06,abs(r-2.6)); return mix(pastel(mix(uCream,uTrim,.25),tone,.35),uCoral*.85,clamp(tick,0.,1.)*.75*step(e.z,-.2)); }
  return pastel(uWall,tone,.5);
}
// A lamp is lit in the pavilion at night, and at any hour there may be a lantern on the stair.
vec3 glow(vec3 p, vec3 n, float m){
  vec3 l=turn(p-FOOT,YAW)-uLamp.xyz; float k=length(l);
  vec3 lantern=uLamp.w*vec3(1.,.62,.3)*(.8*exp(-k*k*.12)+.2*exp(-k*k*.018))*clamp(.55-dot(turn(n,YAW),l/max(k,.01))*.6,0.,1.)*(.5+.5*uNight);
  vec3 q=turn(p-FOOT,YAW)-vec3(TOP+5.2,TOP*RISE+2.2,0.); float d=length(q);
  return lantern+uNight*vec3(1.,.62,.3)*(.75*exp(-d*d*.16)+.22*exp(-d*d*.02))*clamp(.35-dot(n,turn(q,0.)/max(d,.01))*.75,0.,1.);
}
`, floor: DRY };

/** Prim Pets: water, shade, and somewhere for the animals to drink. */
const OASIS = { shapes: `
#define SAFE .72
uniform vec3 uWater, uLeaf, uTrunk, uWall;
const int PALMS=7;
// Where each palm stands, how tall it is, how far it leans, and how big its crown is.
vec4 palm(int i){ return i==0?vec4(-19.,7.6,13.5,3.4):i==1?vec4(-14.6,9.2,10.2,-2.2):i==2?vec4(-22.8,9.4,9.2,-3.4):i==3?vec4(16.,8.6,11.8,-3.2):i==4?vec4(20.4,7.,8.4,2.6):i==5?vec4(24.4,9.4,10.8,1.6):vec4(-26.2,6.,6.2,-1.6); }
float hill(vec3 p, vec3 c, vec3 r){ vec3 q=(p-c)/r; float k=length(q); return (k-1.)*min(r.x,min(r.y,r.z))*.9; }
vec2 tree(vec3 p, vec4 t, float id){
  p-=vec3(t.x,0.,t.y); float H=t.z, L=t.w, y=clamp(p.y/H,0.,1.);
  vec3 b=p-vec3(L*y*y,0.,0.); float far=length(vec3(p.x-L*.6,p.y-H*.6,p.z))-H*.6-5.4; if(far>1.) return vec2(far,1.);
  float ring=.02*sin(p.y*8.); float trunk=max(length(b.xz)-mix(.52,.27,y)-ring-.35*exp(-p.y*1.6),p.y-H)*.8;
  vec3 q=p-vec3(L,H-.1,0.); float r=length(q.xz), S=2.*PI/9., a=atan(q.z,q.x)+id*1.7, k=floor(a/S+.5), h=hash(vec2(k+(k<-4.?9.:0.),id)); a-=k*S+(h-.5)*.16;
  float len=4.1+h*1.2, rise=.62+.5*h, u=clamp(r/len,0.,1.), lat=abs(r*sin(a));
  float arc=rise*r-(.17+.09*(1.-h))*r*r, wide=.78*pow(sin(PI*pow(clamp(u*.96+.02,0.,1.),.62)),.8)*(.72+.28*abs(sin(r*5.2+lat*2.4)))+.03;
  float leaf=max(max((abs(q.y-arc+lat*.75)-.09)*.5,lat-wide),max(r-len,-cos(a)))*.82;
  float nuts=length(vec3(abs(q.x)-.36,q.y+.35,abs(q.z)-.3))-.3;
  return near(near(vec2(trunk,2.),vec2(leaf,3.)),vec2(nuts,4.));
}
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0.);
  for(int i=0;i<PALMS;i++) r=near(r,tree(p,palm(i),float(i)));
  // Smooth stones and low scrub on the bank.
  float s=min(min(hill(p,vec3(-9.4,0.,8.9),vec3(2.2,1.3,1.5)),hill(p,vec3(-6.5,0.,9.5),vec3(1.2,.75,1.))),min(hill(p,vec3(23.4,0.,-7.4),vec3(2.4,1.5,1.7)),hill(p,vec3(26.6,0.,-6.8),vec3(1.2,.8,1.))));
  r=near(r,vec2(s,5.));
  float b=min(min(hill(p,vec3(-22.8,0.,7.2),vec3(2.6,1.7,1.7)),hill(p,vec3(18.4,0.,7.6),vec3(2.7,1.6,1.8))),min(hill(p,vec3(13.2,0.,9.2),vec3(1.7,1.1,1.3)),hill(p,vec3(-16.8,0.,9.),vec3(1.9,1.2,1.3))));
  if(b<1.) b=b*.7-.16*sin(p.x*4.6)*sin(p.y*5.+1.)*sin(p.z*4.6);
  return near(r,vec2(b,6.));
}
// The same sum as pool() in way.ts, where the walker keeps out of the water.
float pool(vec2 q){ vec2 a=(q-vec2(-3.,-1.6))/vec2(23.,8.2), b=(q-vec2(12.5,-4.6))/vec2(12.5,5.2);
  return min(length(a)-1.,(length(b)-1.)*.8)*6.+.5*sin(q.x*.29+1.)+.36*sin(q.x*.71+q.y*.5+2.)+.18*sin(q.x*1.6-q.y*.7)+max(0.,-21.5-q.x)*.8; }
float ground(vec3 q){ vec2 e=(q.xz-vec2(0.,-.5))/vec2(38.5,16.5); return (1.-length(e))*2.3; }
`, paint: `
vec3 paint(vec3 p, vec3 n, float m, float tone){
  if(m<2.5) return pastel(uTrunk,tone+.1*sin(p.y*7.),.4);
  if(m<3.5) return pastel(uLeaf,tone*.8+.14,.35+.4*clamp(-n.y,0.,1.));
  if(m<4.5) return pastel(uCoral,tone,.4);
  if(m<5.5) return pastel(mix(uWall,uRose,.4),tone,.6);
  return pastel(uLeaf,tone,.55);
}
vec3 glow(vec3 p, vec3 n, float m){ return vec3(0.); }
`, floor: `
uniform vec4 uDisc; // the sun's reflection: where it lies, how big it is, and whether there are two (night)
vec3 bare(vec3 q, vec2 P){
  float w=pool(q.xz);
  if(w>0.){ vec3 c=sand(q,shadow(q+vec3(0.,.04,0.)));
    // Damp at the edge, then the first grass.
    c=mix(c,mix(uViolet,uCoral,.5),smoothstep(1.3,0.,w+grain*.8)*.55);
    float green=smoothstep(2.6,.9,w+grain*2.+(noise(q.xz*.5)-.5)*3.)*smoothstep(.2,.9,w)*smoothstep(-2.,6.,q.z); return mix(c,pastel(uLeaf,.75+grain*.2,.4),green*.8); }
  float ripple=sin(q.z*5.2+fbm(q.xz*.22)*8.)*(.35+.65*noise(q.xz*vec2(.12,.6)));
  vec3 at=q+vec3(ripple*.1,0.,0.), up=vec3(INTO.x,-INTO.y,INTO.z); float m, t=march(at+up*.05,up,60.,m);
  float deep=smoothstep(0.,-4.5,w), y=(q.z+8.)/16.;
  vec3 sky=mix(mix(uWater,uHazeTop,.35),mix(uHaze,uPeach,.35),smoothstep(.15,1.05,y+grain*.35+ripple*.06)); vec3 c=mix(sky,mix(uWater,uDeep,.2),smoothstep(.75,-.1,y+grain*.3)*.6);
  c=mix(c,uCream,smoothstep(.62,.9,ripple*.5+.45+grain*.4)*.3);
  // The light lying on it, broken by the ripples.
  vec2 d=(P-uDisc.xy)+vec2(ripple*2.6,0.); float disc=smoothstep(uDisc.z+.8,uDisc.z-.8,length(d)+grain*2.4); c=mix(c,uSun,disc*(.9-.55*smoothstep(-.3,-.75,ripple+grain*.4)));
  if(uDisc.w>.5) c=mix(c,uSun,smoothstep(uDisc.z*.58+.8,uDisc.z*.58-.8,length(d-vec2(uDisc.z*2.2,-uDisc.z*.8))+grain*1.)*.85);
  if(t>0.){ vec3 p=at+up*t, n=normal(p); vec3 r=colour(p,n,m,shadow(p+n*.05)); c=mix(c,mix(r,uWater,.34),.78*(1.-.35*smoothstep(.2,.9,ripple))); }
  float sh=shadow(q+vec3(0.,.04,0.)); c=mix(c,uDeep,(1.-sh)*.12);
  c=mix(c,uCream,smoothstep(.55,.1,abs(w+.35)+grain*.6)*.55);
  return c+grain*.05;
}` };

/** The Swiggy agent: a market with everything for dinner. Its lanterns are lit at night. */
const MARKET = { shapes: `
#define SAFE .8
uniform vec3 uWall, uTrim, uTrunk, uMustard, uTeal, uRosy, uSage;
uniform vec4 uRoof[5]; // where each roof is, and which way it is turned
uniform vec2 uAir[5];  // how far it rolls, and how much it is flying
uniform float uTime;
const int STALLS=5;
// Where each stall stands, how it is turned, and how tall and wide it is.
vec4 stall(int i){ return i==0?vec4(-25.4,1.6,.26,7.):i==1?vec4(-13.2,4.6,-.12,9.):i==2?vec4(0.,2.2,.10,7.6):i==3?vec4(12.6,5.,-.16,9.8):vec4(25.,1.6,-.30,7.); }
float scallop(float x){ return .34*abs(sin(x*PI/1.5)); }
vec3 into(vec3 p, vec4 s){ return turn(p-vec3(s.x,0.,s.y),s.z); }
vec2 shop(vec3 p, vec4 s, float id){
  p=into(p,s); float H=s.w; float far=box(p-vec3(0.,H*.5,0.),vec3(5.2,H*.5+1.1,4.4)); if(far>1.2) return vec2(far,0.);
  float post=max(length(vec2(abs(p.x)-4.1,abs(p.z)-2.4))-.15,p.y-H+.3+(2.6-p.z)*.30+.28*cos(p.x*PI/9.));
  vec2 r=vec2(post,1.);
  // The counter, and heaps of spice along it.
  r=near(r,vec2(box(p-vec3(0.,.95,-1.1),vec3(3.7,.95,1.1)),2.));
  float k=clamp(floor((p.x+3.6)/1.8),0.,3.); vec3 c=p-vec3(-2.7+k*1.8,1.95,-1.15);
  r=near(r,vec2(cyl(c,.8,.16),3.)); r=near(r,vec2(cone(c-vec3(0.,.12,0.),.72,1.05+.3*hash(vec2(k,id)))*.95,20.+mod(k*2.+id*3.,7.)));
  // A lantern at one corner.
  vec3 l=p-vec3(id==1.||id==3.?-3.6:3.6,H-3.35,-3.1); r=near(r,vec2(min(length(l*vec3(1.,.82,1.))-.46,stick(l,vec3(0.),vec3(0.,1.1,0.),.045)),5.));
  return r;
}
// A roof slopes to the front and ends in scallops, and sags a little between its poles. In the air it ripples, and the
// scallops hang as a fringe.
vec3 under(vec3 p, int i){ p=turn(p-uRoof[i].xyz,uRoof[i].w); float c=cos(uAir[i].x), s=sin(uAir[i].x); p.xy=mat2(c,s,-s,c)*p.xy; return p; }
vec2 roof(vec3 p, int i){
  p=under(p,i); float id=10.+float(i), far=box(p-vec3(0.,-.8,0.),vec3(5.,2.7,3.6)); if(far>1.2) return vec2(far,id);
  float air=uAir[i].y, slope=mix(.30,.38,air), x=abs(p.x);
  float wave=air*(.5*sin(p.x*.95-uTime*2.1+float(i)*1.7)*(.6+.08*x)+.16*sin(p.z*1.3+uTime*1.6+float(i)));
  float sag=.28*cos(p.x*PI/9.)*(1.-air)+wave, y=p.y+(2.6-p.z)*slope+sag, front=-5.7*slope-sag;
  float cloth=max(max(x-4.5,abs(p.z)-3.1),abs(y)-.1)*.8;
  float drop=mix(.74+scallop(p.x),.42+.34*step(.45,fract(p.x*2.2)),air);
  float hang=max(max(x-4.5,abs(p.z+3.1)-.09),max(p.y-front,front-drop-p.y))*.7;
  return vec2(min(cloth,hang),id);
}
vec2 pot(vec3 p, vec3 at, float s){ p=(p-at)/s; float q=length(p.xz), y=p.y; float r=.62+.42*sin(clamp(y,0.,1.9)*1.55+.15)-.5*smoothstep(1.35,1.75,y)+.22*smoothstep(1.8,2.05,y); return vec2(max(q-r,max(y-2.05,-y))*.6*s,4.); }
vec2 heap(vec3 p, vec3 at, float R, float id){ p-=at; vec2 r=vec2(max(cyl(p-vec3(0.,.45,0.),R+.14*p.y,.45),0.)*.9+min(cyl(p-vec3(0.,.45,0.),R,.45),0.),3.); return near(r,vec2(cone(p-vec3(0.,.8,0.),R*.94,R*1.05)*.95,20.+id)); }
vec2 map(vec3 p){
  vec2 r=vec2(1e3,0.);
  for(int i=0;i<STALLS;i++) r=near(near(r,shop(p,stall(i),float(i))),roof(p,i));
  r=near(r,heap(p,vec3(-19.6,0.,-4.6),1.35,0.)); r=near(r,heap(p,vec3(-16.4,0.,-3.4),1.1,3.)); r=near(r,heap(p,vec3(6.4,0.,-4.4),1.35,5.)); r=near(r,heap(p,vec3(9.5,0.,-3.2),1.1,1.)); r=near(r,heap(p,vec3(-8.2,0.,-3.6),1.05,4.));
  r=near(r,pot(p,vec3(18.6,0.,-3.4),1.25)); r=near(r,pot(p,vec3(21.,0.,-4.6),.85)); r=near(r,pot(p,vec3(-31.6,0.,-1.4),1.15));
  return r;
}
float ground(vec3 q){ vec2 e=(q.xz-vec2(0.,-.6))/vec2(38.,12.); return (1.-length(e))*2.2; }
`, paint: `
vec3 cloth(float id){ return id<.5?uCoral:id<1.5?uMustard:id<2.5?uTeal:id<3.5?uRosy:uMustard; }
vec3 spice(float k){ return k<.5?uMustard:k<1.5?uCoral:k<2.5?uSage:k<3.5?uRosy:k<4.5?uTeal:k<5.5?mix(uCoral,uDeep,.3):uCream; }
vec3 paint(vec3 p, vec3 n, float m, float tone){
  if(m<1.5) return pastel(uTrunk,tone,.6);
  if(m<2.5) return pastel(uWall,tone,.35+.5*step(n.y,.5)*clamp(1.-p.y/2.,0.,1.));
  if(m<3.5) return pastel(uTrunk,tone+.1*sin(p.y*16.),.3);
  if(m<4.5) return pastel(mix(uWall,uCoral,.35),tone,.7-p.y*.2);
  if(m<5.5) return mix(pastel(uTrim,tone,.3),vec3(1.,.8,.5),uNight);
  if(m<19.){ int i=int(m-10.+.5); vec3 q=under(p,i); float s=step(.5,fract(q.x/1.5)); return pastel(s>.5?cloth(float(i)):mix(uCream,uTrim,.3),tone,.3+(q.z<-2.9?.3:0.)); }
  return mix(pastel(spice(m-20.),tone,.25+.3*n.y),spice(m-20.),.34*(1.-smoothstep(.2,.5,tone)));
}
vec3 glow(vec3 p, vec3 n, float m){
  if(uNight<.5||(m>4.5&&m<5.5)) return vec3(0.); vec3 g=vec3(0.);
  for(int i=0;i<STALLS;i++){ vec4 s=stall(i); vec3 q=into(p,s)-vec3(i==1||i==3?-3.6:3.6,s.w-3.35,-3.1); float d=length(q); g+=vec3(1.,.6,.28)*(.55*exp(-d*d*.09)+.24*exp(-d*d*.018))*clamp(.45-dot(turn(n,s.z),q/max(d,.01))*.7,0.,1.); }
  return g;
}
`, floor: DRY };

const PLACES = { dial: DIAL, oasis: OASIS, market: MARKET };

export function placeShader(name: PlaceName) {
  const { shapes, paint, floor } = PLACES[name];
  return START + SHAPES + shapes + LOOKING + PASTEL + paint + COLOUR + floor + DRAW;
}
