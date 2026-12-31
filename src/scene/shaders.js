export const skyVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`;

// Sky, sun, clouds, stars, the Margalla ridges, Faisal Mosque and the city, in one full-screen pass.
export const skyFrag = `
precision highp float;
varying vec2 vUv; uniform float uT, uTod, uAspect, uX, uZ, uTilt;
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float n1(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+7.1; a*=.5; } return s; }
float ridge(float x, float s){ return n1(x+s)*.6+n1(x*2.3+s*3.)*.27+n1(x*6.1+s)*.09+n1(x*15.+s)*.04; }
vec3 g4(vec3 a, vec3 b, vec3 c, vec3 d, float t){ return t<.45 ? mix(a,b,t/.45) : t<.72 ? mix(b,c,(t-.45)/.27) : mix(c,d,(t-.72)/.28); }
void main(){
  vec2 p = vec2((vUv.x-.5)*uAspect, vUv.y + uTilt); float t = uTod;
  vec3 top = g4(vec3(.05,.30,.47), vec3(.10,.32,.42), vec3(.055,.13,.18), vec3(.012,.035,.06), t);
  vec3 mid = g4(vec3(.22,.58,.66), vec3(.88,.52,.26), vec3(.34,.09,.10), vec3(.02,.075,.11), t);
  vec3 low = g4(vec3(.93,.80,.52), vec3(.98,.42,.13), vec3(.66,.16,.07), vec3(.05,.14,.17), t);
  vec3 c = mix(low, mid, smoothstep(.24,.52,p.y)); c = mix(c, top, smoothstep(.45,1.,p.y));
  float night = smoothstep(.72,.95,t);
  vec2 sun = vec2(.31*uAspect, mix(.80,.20,smoothstep(0.,.66,t)));
  float sd = length(p-sun); vec3 sc = mix(vec3(1.,.93,.72), vec3(1.,.42,.16), smoothstep(.1,.6,t));
  c += sc*(.34*exp(-sd*3.2))*(1.-night); c = mix(c, sc, smoothstep(.062,.058,sd)*(1.-night));
  vec2 mo = p-vec2(.19*uAspect,.80); float md = smoothstep(.042,.039,length(mo))*smoothstep(.036,.040,length(mo-vec2(.018,.010)));
  c = mix(c, vec3(.95,.90,.74), md*night);
  float cl = fbm(vec2(p.x*1.5+uT*.012+uX*.02, p.y*4.6-uZ*.004)); cl = smoothstep(.50,.82,cl)*smoothstep(.26,.5,p.y);
  vec3 cc = g4(vec3(1.,.97,.90), vec3(1.,.74,.46), vec3(.62,.19,.14), vec3(.05,.11,.14), t);
  c = mix(c, cc, cl*.62);
  vec2 sg = floor(p*120.); float st = step(.9965, h2(sg))*smoothstep(.26,.08,length(fract(p*120.)-.5))*(.5+.5*sin(uT*2.+h2(sg+3.)*40.));
  c += st*night*smoothstep(.36,.6,p.y)*(1.-cl)*.8;
  float mx = p.x + .20*uAspect + uX*.004, base = .245;
  float tent = base + .052*pow(max(0.,1.-abs(mx)/.062),.8); float mos = step(p.y,tent)*step(abs(mx),.062);
  for(int i=0;i<4;i++){ float o = i==0?-.078:i==1?-.052:i==2?.052:.078; float hh=base+.092; mos=max(mos, step(abs(mx-o), .0022*(1.-.7*smoothstep(base+.05,hh,p.y)))*step(p.y,hh)); }
  vec3 rf = g4(vec3(.24,.47,.50), vec3(.50,.26,.18), vec3(.24,.075,.08), vec3(.018,.055,.075), t);
  vec3 rn = g4(vec3(.018,.095,.085), vec3(.035,.075,.066), vec3(.020,.032,.036), vec3(.006,.014,.020), t);
  for(int i=0;i<4;i++){ float k=float(i)/3.; float s=mix(1.3,2.1,k);
    if(i==2) c = mix(c, mix(rf,rn,.5), mos);
    float y = mix(.29,.07,k) + ridge(p.x*s+uX*mix(.006,.035,k)-uZ*mix(.0004,.0024,k), 11.3*float(i)+3.)*mix(.19,.17,k)-.03;
    float e = smoothstep(y+.0016,y-.0016,p.y); vec3 rc = mix(rf,rn,k<.01?0.:mix(.78,1.,(k-.333)/.667)); rc += low*.12*(1.-k)*smoothstep(y-.16,y,p.y)*(1.-night);
    if(i>1){ vec2 q=vec2(p.x+uX*.01,p.y)*vec2(120.,150.); float l=step(.93,h2(floor(q)+float(i)*9.))*smoothstep(.42,.1,length(fract(q)-.5)); l*=smoothstep(y,y-.03,p.y)*(.65+.35*sin(uT*1.5+h2(floor(q))*60.)); rc += vec3(1.,.66,.28)*l*smoothstep(.6,.9,t)*mix(.13,.95,smoothstep(-.05,.35,p.x/max(uAspect,1.))); }
    c = mix(c, rc, e); }
  c += (h2(gl_FragCoord.xy)-.5)*.012;
  gl_FragColor = vec4(c,1.);
  #include <colorspace_fragment>
}`;

// Paper: a diamond kite at uMorph 0, a flat print at uMorph 1.
export const clothVert = `
uniform float uT, uMorph, uS, uPhase, uWind; uniform vec2 uRect; varying vec2 vP; varying vec3 vN; varying vec3 vW;
vec3 cloth(vec2 p){
  float m=uMorph, a=.7853982*(1.-m), k=sin(m*3.14159);
  vec2 q=p*mix(vec2(uS),uRect*.5,m); float c=cos(a), s=sin(a); vec2 r=vec2(c*q.x-s*q.y, s*q.x+c*q.y);
  float across=(p.x-p.y)*.5, w=uT*2.6+uPhase;
  float z=-across*across*uS*.42*(1.-m);
  z+=uWind*mix(uS*.075,.05,m)*(sin(p.x*3.1+w)+.6*sin(p.y*4.3-w*1.3+p.x*2.));
  z+=k*uWind*uS*.42*(sin(p.x*2.4+w*1.7)*cos(p.y*2.1-w));
  return vec3(r,z);
}
void main(){ vec2 p=position.xy; vP=p; vec3 a=cloth(p), b=cloth(p+vec2(.04,0.)), d=cloth(p+vec2(0.,.04));
  vN=normalize(mat3(modelMatrix)*normalize(cross(b-a,d-a))); vec4 w=modelMatrix*vec4(a,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const clothFrag = `
uniform sampler2D uPat, uShot; uniform float uMorph, uHasShot, uTod, uAlpha; uniform vec3 uFog; varying vec2 vP; varying vec3 vN; varying vec3 vW;
void main(){
  vec2 uv=vP*.5+.5; vec3 pat=texture2D(uPat,uv).rgb;
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN); float back=dot(N,V)<0.?1.:0.; if(back>.5) N=-N;
  vec3 L=normalize(vec3(.55,.55,.5)); float d=dot(N,L);
  float light=.62+.42*max(d,0.)+.30*max(-d,0.); light*=mix(1.,.62,smoothstep(.6,1.,uTod));
  vec3 warm=mix(vec3(1.02,1.,.95),vec3(1.05,.88,.76),smoothstep(.2,.6,uTod));
  vec3 c=pat*light*warm;
  if(uHasShot>.5){
    vec2 su=(uv-.5)*vec2(1.024,1.038)+.5; vec3 shot=texture2D(uShot,su).rgb; float inb=step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.);
    shot=mix(vec3(.98,.90,.72),shot,inb); float rad=max(abs(vP.x),abs(vP.y));
    float k=smoothstep(0.,.18,uMorph*1.35-.12-rad); c=mix(c, shot*mix(light,1.,.78), k*(1.-back)); }
  float f=smoothstep(38.,120.,distance(cameraPosition,vW)); c=mix(c,uFog,f*.75);
  gl_FragColor=vec4(c,uAlpha);
  #include <colorspace_fragment>
}`;

export const tailVert = `
uniform float uT, uPhase, uLen, uWide, uDrag; varying float vV;
void main(){ float v=.5-position.y; vV=v; float w=uT*4.+uPhase;
  vec3 p=vec3(position.x*uWide*(1.-v*.35), -v*uLen, 0.);
  p.x+=(sin(v*7.-w)*.13+sin(v*13.-w*1.6)*.05)*uLen*v + uDrag*v*v*uLen; p.z+=cos(v*6.-w)*.14*uLen*v;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
export const tailFrag = `
uniform vec3 uA,uB; uniform float uAlpha, uTod; varying float vV;
void main(){ vec3 c=mod(floor(vV*9.),2.)<.5?uA:uB; gl_FragColor=vec4(c*mix(.95,.6,smoothstep(.6,1.,uTod)),uAlpha);
  #include <colorspace_fragment>
}`;

// String with a constant pixel width, sagging between uA (hand) and uB (kite).
export const lineVert = `
attribute float side; uniform vec3 uA,uB; uniform float uSag,uPx,uT; uniform vec2 uRes; varying float vT;
vec3 at(float s){ vec3 p=mix(uA,uB,s); float b=4.*s*(1.-s); p.y-=uSag*b; p.x+=sin(uT*1.7+s*6.)*.06*b; return p; }
void main(){ float t=position.x; vT=t; vec4 a=projectionMatrix*viewMatrix*vec4(at(t),1.), b=projectionMatrix*viewMatrix*vec4(at(t+.02),1.);
  vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; d=normalize(d+vec2(1e-5)); a.xy+=vec2(-d.y,d.x)/uRes*uPx*side*a.w; gl_Position=a; }`;
export const lineFrag = `uniform vec3 uC; uniform float uAlpha; varying float vT; void main(){ gl_FragColor=vec4(uC,uAlpha*smoothstep(0.,.08,vT));
  #include <colorspace_fragment>
}`;
