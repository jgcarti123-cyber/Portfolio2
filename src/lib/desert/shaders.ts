// The pastel: how the desert is laid down by the graphics card. dune(), climb() and base() are the same sums as in dunes.ts.
import { FOOT, MOST, SIZE } from "./dunes";

/** The nearest and furthest sand that is drawn. */
const NEAR = 34;
const FAR = 520;
/** How many rows of points the sheet of sand has, from near to far. */
export const ROWS = 520;
/** How far off the lamp over a valley hangs. */
const LAMP = 392;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;

const FIELD = `
uniform vec4 uDunes[${(MOST * SIZE) / 4}];
uniform int uCount;
uniform float uDrift;

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
}
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+1.)*.15; }

// The crest of a dune: how high it is at v along it, from its middle.
uniform vec4 uCut; // taper, roll, hollow, soft
uniform vec3 uLie; // lean, climb, how high the lamp hangs
float crest(vec4 b, vec4 c, float v){
  float q=v/b.y;
  return b.x*pow(1.-q*q,uCut.x)*smoothstep(0.,.4,1.-abs(q))*(1.+uLie.x*q)*(1.+uCut.y*sin(1.3*c.y*v+2.3*c.z));
}
// One dune at a place: its height, how far past the crest this is, how far along it, and the crest's height there.
vec4 dune(int i, vec2 w){
  vec4 a=uDunes[i*3], b=uDunes[i*3+1], c=uDunes[i*3+2];
  vec2 d=w-a.xy; float u=d.x*a.z+d.y*a.w, v=d.y*a.z-d.x*a.w, q=v/b.y;
  if(abs(q)>=1.) return vec4(-9.,0.,v,0.);
  float e=pow(1.-q*q,uCut.x)*smoothstep(0.,.4,1.-abs(q))*(1.+uLie.x*q), H=crest(b,c,v);
  float turn=c.x*c.y*cos(c.y*v+c.z), s=(u-c.x*sin(c.y*v+c.z))/sqrt(1.+turn*turn);
  float t=abs(s)/((s<0.?b.z:b.w)*(.4+.6*e));
  return vec4(t>=1.?-9.:H*pow(1.-t,uCut.z),s,v,H);
}
// Dunes run into each other softly.
float join(float g, float h){ float r=uCut.w, m=max(r-abs(g-h),0.)/r; return max(g,h)+m*m*r*.25*smoothstep(0.,r*1.6,min(g,h)); }
float climb(float z){ float up=max(z-${FOOT.toFixed(1)},0.); return up*up/(up+40.)*uLie.y; }
float base(vec2 w){ return (fbm(vec2(w.x*.045-uDrift,w.y*.05)+5.)-.5)*1.1; }
float ground(vec2 w){ float g=0.; for(int i=0;i<uCount;i++) g=join(g,dune(i,w).x); return g+climb(w.y)+base(w); }

// Where the light comes from: the sun, or a lamp hanging low over the land.
uniform vec3 uLight; uniform float uLamp;
vec3 light(vec2 w){ return normalize(mix(uLight,normalize(vec3(-w.x,uLie.z,${LAMP.toFixed(1)}-w.y)),uLamp)); }
`;

const VIEW = `
uniform vec2 uSize;
uniform vec3 uEye; // focal length, horizon, height of the eye
`;

/** A sheet of sand running from the reader's feet to the horizon. Its shadows are worked out here, point by point. */
export const LAND_VERTEX = `${HEAD}
in vec2 a;
out vec2 p;
out float shade;
${VIEW}${FIELD}
float rowAt(float t){ return t<.1?mix(${NEAR.toFixed(1)},${FOOT.toFixed(1)},t*10.):${FOOT.toFixed(1)}*pow(${(FAR / FOOT).toFixed(5)},(t-.1)/.9); }
// Which side of the highest crest here a place lies on.
float past(vec2 w){ float g=1., s=0.; for(int i=0;i<uCount;i++){ vec4 d=dune(i,w); if(d.x>g){ g=d.x; s=d.y; } } return s; }
void main(){
  // Few rows for the flat sand in front, many for the dunes.
  float z=rowAt(a.y), z0=rowAt(a.y-1./${ROWS - 1}.), z1=rowAt(a.y+1./${ROWS - 1}.);
  float sx=(a.x*1.06-.03)*uSize.x, k=(sx-uSize.x*.5)/uEye.x;
  // The rows on both sides of a crest bend to meet it, so that its edge is drawn clean whichever way it slopes.
  float s0=past(vec2(k*z0,z0)), s1=past(vec2(k*z1,z1));
  if(s0*s1<0.&&abs(s0-s1)<(z1-z0)*3.) z=mix(z0,z1,s0/(s0-s1));
  p=vec2(k*z,z);
  float h=ground(p), y=uEye.y+uEye.x*(uEye.z-h)/z;
  // Dunes shade dunes, more softly the further the shadow has come.
  vec3 L=light(p); shade=1.; float s=.7+z*.004;
  for(int i=0;i<20;i++){
    float l=h+.08+L.y*s;
    shade=min(shade,clamp(.5+(l-ground(p+L.xz*s))*4./s,0.,1.));
    if(l>90.||shade<=0.) break;
    s*=1.27;
  }
  gl_Position=vec4((sx/uSize.x*2.-1.)*z,(1.-y/uSize.y*2.)*z,(log(z/${NEAR.toFixed(1)})*${(2 / Math.log(FAR / NEAR)).toFixed(6)}-1.)*z,z);
}`;

const PASTEL = `
uniform float uScale, uEdge;
uniform vec3 uHaze, uCream, uPeach, uCoral, uDeep, uViolet, uRose;
vec2 P; float grit, grain;
// Where on the sheet this is, and the grain of the paper there.
void paper(){
  P=vec2(gl_FragCoord.x/uScale, uSize.y-gl_FragCoord.y/uScale);
  grit=hash(floor(gl_FragCoord.xy*.62)+.5);
  grain=grit*.6+hash(floor(gl_FragCoord.xy*.36)+3.5)*.4-.5;
}
// The drawing crumbles before it reaches the sides of the column. On a phone it runs off the screen.
float sides(){ return uEdge>0.?min(P.x,uSize.x-P.x)/uEdge-.34:1.2; }
`;

export const QUAD_VERTEX = `${HEAD}
in vec2 a; out vec2 q;
void main(){ q=a; gl_Position=vec4(a*2.-1.,1.,1.); }`;

export const LAND_FRAGMENT = `${HEAD}
in vec2 p; in float shade; out vec4 o;
uniform vec3 uLow; uniform vec2 uGlow; // the light thrown back into the shade, the haze
uniform float uGust, uClock;
uniform sampler2D uMask; uniform int uWords; uniform vec4 uWord[4]; uniform vec2 uWordAt[4];
${VIEW}${FIELD}${PASTEL}
void main(){
  paper();
  // Whose sand this is, how high it lies and which way it leans.
  float g=0., best=0.; vec4 mine=vec4(0.); int own=-1;
  for(int i=0;i<uCount;i++){ vec4 d=dune(i,p); g=join(g,d.x); if(d.x>best){ best=d.x; mine=d; own=i; } }
  float land=climb(p.y)+base(p), h=g+land, e=.05+p.y*.0016;
  vec3 n=normalize(vec3(h-ground(p+vec2(e,0.)),e,h-ground(p+vec2(0.,e)))), L=light(p);
  // 1 on flat, open sand.
  float lit=max(dot(n,L),0.)/L.y*shade, tone=lit+grain*.16;
  // How far down the slope from the crest, 0 to 1.
  float down=own>=0?1.-clamp(best/max(mine.w,1.),0.,1.):1., far=smoothstep(150.,430.,p.y);
  float soft=noise(p*.035+fract(float(max(own,0))*.37+.1)*9.)-.5;

  // The light side goes from cream at the crest through peach to coral; the dark side from deep blue up into violet.
  vec3 warm=mix(uCoral,uPeach,smoothstep(.45,1.05,lit+grain*.35-(down-.5)*.3+soft*.5));
  warm=mix(warm,uCream,smoothstep(.95,1.55,lit+grain*.4-down*.35+.12));
  vec3 cool=mix(uDeep,uViolet,smoothstep(0.,.85,down+grain*.32+soft*.3));
  // At its foot the shade catches the light of the bright sand in front of it.
  cool=mix(cool,uRose,uGlow.x*smoothstep(.5,1.,down+grain*.4)*(1.-far*.5));
  vec3 c=mix(cool,mix(uRose,warm,smoothstep(.42,.75,tone)),smoothstep(.2,.5,tone));
  // The flat between the dunes.
  vec3 flat_=mix(uCoral,uPeach,smoothstep(.55,1.1,tone+grain*.3+(noise(p*.05)-.5)*.5));
  flat_=mix(mix(uViolet,uRose,uGlow.x*.6),flat_,smoothstep(.2,.5,tone));
  c=mix(flat_,c,smoothstep(0.,7.,best+grain*2.5+(noise(p*.08)-.5)*3.));
  // Warmer underfoot, so the words stand clear of it.
  c=mix(c,uPeach,smoothstep(135.,70.,p.y)*.55*smoothstep(.3,.6,tone));
  // A thin line of light along every crest, like a knife's edge.
  c=mix(c,uCream,smoothstep(1.5,.3,abs(mine.y)*uEye.x/p.y)*smoothstep(2.,7.,mine.w)*(.67+grain*.45));

  // The page's words throw shadows.
  float word=0.;
  for(int i=0;i<uWords;i++){
    float q=(uWordAt[i].x-p.y)/uLow.z; if(q<=0.||q>60.) continue;
    vec2 m=vec2((p.x+uLow.x*q-uWord[i].x)/(uWord[i].y-uWord[i].x),(h+uLow.y*q-uWord[i].z)/uWord[i].w);
    if(m.x>0.&&m.x<1.&&m.y>-.3&&m.y<.95) word=max(word,texture(uMask,vec2(m.x*uWordAt[i].y,(float(i)+.75-m.y*.62)/4.)).a);
  }
  c=mix(c,uViolet,word*.5);
  c=mix(c,uHaze,far*uGlow.y);

  // Ripples that follow the crests, then sheets of loose sand running over everything while the wind blows.
  float flow=best>1.?mine.y*.9+mine.z*.12:p.y*.8;
  float ripple=sin(flow+fbm(p*.045)*7.)*smoothstep(300.,90.,p.y)*smoothstep(.4,.62,fbm(p*.04+4.))*.15;
  c=mix(c,mix(uCoral,uViolet,.55),max(0.,ripple)*smoothstep(.3,.6,tone)); c=mix(c,uCream,max(0.,-ripple)*.8);
  if(uGust>0.){
    float sheet=fbm(vec2(p.x*.02-uClock*.55+noise(p*.03)*1.5,p.y*.085+3.));
    // Soft veils, and only where the light falls, so the dark faces keep their shape.
    c=mix(c,uCream,smoothstep(.46,.8,sheet)*uGust*smoothstep(330.,80.,p.y)*smoothstep(.3,.7,tone)*(.4+grain*.2));
  }
  c+=grain*.06;

  float side=sides(), foot=(uSize.y-10.-P.y)/70.-.3; side+=smoothstep(.5,1.,side)*.4;
  float body=min(side+(noise(P*.02)-.5)*.5,foot+(noise(P*vec2(.012,.03))-.5)*.8);
  float al=smoothstep(.02,.62,body+grain*.75)*(.965+grain*.07);
  al*=mix(.8,1.,smoothstep(0.,.3,noise(gl_FragCoord.xy*.5)*.6+grit*.4));
  o=vec4(c*al,al);
}`;

export const COPY_FRAGMENT = `${HEAD}
in vec2 q; out vec4 o; uniform sampler2D uPicture;
void main(){ o=texture(uPicture,q); }`;

/** Sand in the air. Every grain belongs to a crest, leaves it downwind and falls behind it. */
export const GRAIN_VERTEX = `${HEAD}
in vec4 a; out float al; out float tone; out float tilt;
uniform sampler2D uDepth; uniform float uScale, uClock, uGust, uEdge;
${VIEW}${FIELD}
void main(){
  int i=int(a.x*float(uCount)); vec4 b=uDunes[i*3], d=uDunes[i*3+1], c=uDunes[i*3+2];
  float v=(a.y*2.-1.)*d.y*.86, life=fract(a.z*7.+uClock*(.32+a.w*.3)), blow=.35+uGust;
  float u=c.x*sin(c.y*v+c.z)+life*(9.+a.w*26.)*blow, H=crest(d,c,v);
  vec2 w=b.xy+vec2(u*b.z-v*b.w,u*b.w+v*b.z);
  float h=H+climb(w.y)+base(w)+(2.4+4.2*a.z)*life*(1.-life*.72)*blow+sin(life*9.+a.y*40.)*.35-life*life*3.*a.w, z=w.y;
  vec2 s=vec2(uSize.x*.5+uEye.x*w.x/z,uEye.y+uEye.x*(uEye.z-h)/z);
  float seen=${NEAR.toFixed(1)}*pow(${(FAR / NEAR).toFixed(5)},texelFetch(uDepth,ivec2(s.x*uScale,(uSize.y-s.y)*uScale),0).r);
  al=seen>z*.985&&H>3.?pow(1.-life,2.2)*smoothstep(0.,.04,life)*clamp(uGust*.9+.12,0.,1.):0.;
  if(uEdge>0.) al*=smoothstep(40.,150.,min(s.x,uSize.x-s.x));
  tone=a.w; tilt=(.1-life*.5)*.7;
  gl_Position=vec4(s.x/uSize.x*2.-1.,1.-s.y/uSize.y*2.,0.,1.);
  gl_PointSize=uScale*(1.7+a.w*1.9*uGust)*clamp(190./z,.75,1.35);
}`;

export const GRAIN_FRAGMENT = `${HEAD}
in float al; in float tone; in float tilt; out vec4 o; uniform vec3 uGrain, uPeach;
void main(){
  vec2 q=gl_PointCoord-.5; if(al<=.01||abs(q.y+q.x*tilt)>.17) discard;
  float k=al*.8*smoothstep(.5,.1,abs(q.x)); o=vec4(mix(uGrain,uPeach,tone)*k,k);
}`;
