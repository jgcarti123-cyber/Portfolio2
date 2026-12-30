// The oasis, as the graphics card draws it: solid shapes, seen from a little above and lit from the left, then rubbed
// on in the same pastel as the dunes.
import { PITCH } from "./way";

const f = (v: number) => (Number.isInteger(v) ? `${v}.` : `${v}`);

const START = `#version 300 es
precision highp float;
precision highp int;
out vec4 o;
`;

const SHAPES = `
uniform vec2 uSize; uniform float uScale, uPx, uEdge; uniform vec2 uAt; uniform vec3 uLight;
uniform vec3 uHazeTop, uHaze, uCream, uPeach, uCoral, uDeep, uViolet, uRose;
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
const float PITCH=${f(PITCH)};
const vec3 INTO=vec3(0.,-sin(PITCH),cos(PITCH)), UP=vec3(0.,cos(PITCH),sin(PITCH));
float land(vec2 q){ return (fbm(q*.07+3.)-.5)*.9; }
vec3 normal(vec3 p){ vec2 e=vec2(.02,0.); return normalize(vec3(map(p+e.xyy).x-map(p-e.xyy).x,map(p+e.yxy).x-map(p-e.yxy).x,map(p+e.yyx).x-map(p-e.yyx).x)); }
float march(vec3 ro, vec3 rd, float far, out float m){ float t=0.; m=-1.;
  for(int i=0;i<150;i++){ vec2 d=map(ro+rd*t); if(d.x<.012){ m=d.y; return t; } t+=d.x*SAFE; if(t>far) break; } return -1.; }
float shadow(vec3 p){ float s=1., t=.15;
  for(int i=0;i<70;i++){ vec3 q=p+uLight*t; float d=map(q).x; if(d<.01) return 0.; s=min(s,9.*d/t); t+=max(d*SAFE,.06); if(t>60.) break; } return clamp(s,0.,1.); }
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
  return c+grain*.07;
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
  else { c=bare(q); cover=smoothstep(.02,.62,body+grain*.75); }
  float al=clamp(cover,0.,1.)*(.965+grain*.07)*mix(.76,1.,smoothstep(0.,.3,noise(gl_FragCoord.xy*.5)*.6+grit*.4));
  o=vec4(clamp(c,0.,1.)*al,al);
}`;

/** Water, shade, and somewhere for the animals to drink. */
const OASIS = {
  shapes: `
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
// The same sum as pool() in way.ts, where the dog keeps out of the water.
float pool(vec2 q){ vec2 a=(q-vec2(-3.,-1.6))/vec2(23.,8.2), b=(q-vec2(12.5,-4.6))/vec2(12.5,5.2);
  return min(length(a)-1.,(length(b)-1.)*.8)*6.+.5*sin(q.x*.29+1.)+.36*sin(q.x*.71+q.y*.5+2.)+.18*sin(q.x*1.6-q.y*.7)+max(0.,-21.5-q.x)*.8; }
float ground(vec3 q){ vec2 e=(q.xz-vec2(0.,-.5))/vec2(38.5,16.5); return (1.-length(e))*2.3; }
`,
  paint: `
vec3 paint(vec3 p, vec3 n, float m, float tone){
  if(m<2.5) return pastel(uTrunk,tone+.1*sin(p.y*7.),.4);
  if(m<3.5) return pastel(uLeaf,tone*.8+.14,.35+.4*clamp(-n.y,0.,1.));
  if(m<4.5) return pastel(uCoral,tone,.4);
  if(m<5.5) return pastel(mix(uWall,uRose,.4),tone,.6);
  return pastel(uLeaf,tone,.55);
}
`,
  floor: `
vec3 bare(vec3 q){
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
  if(t>0.){ vec3 p=at+up*t, n=normal(p); vec3 r=colour(p,n,m,shadow(p+n*.05)); c=mix(c,mix(r,uWater,.34),.78*(1.-.35*smoothstep(.2,.9,ripple))); }
  float sh=shadow(q+vec3(0.,.04,0.)); c=mix(c,uDeep,(1.-sh)*.12);
  c=mix(c,uCream,smoothstep(.55,.1,abs(w+.35)+grain*.6)*.55);
  return c+grain*.05;
}`,
};

export const OASIS_FRAGMENT =
  START + SHAPES + OASIS.shapes + LOOKING + PASTEL + OASIS.paint + COLOUR + OASIS.floor + DRAW;
