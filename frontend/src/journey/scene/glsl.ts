/** Shared shader vocabulary. One fire lights everything. */
export const COMMON = /* glsl */ `
  float hash11(float p){ p = fract(p*.1031); p *= p+33.33; p *= p+p; return fract(p); }
  float hash21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vnoise(vec2 p){
    vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x), mix(hash21(i+vec2(0,1)),hash21(i+vec2(1,1)),f.x), f.y);
  }
  float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vnoise(p); p=p*2.03+17.1; a*=.5; } return s; }
  const vec3 INK  = vec3(.0033,.0021,.0018);
  const vec3 EMBER= vec3(.62,.17,.028);
  const vec3 AMBER= vec3(1.,.42,.095);
  const vec3 FIRE = vec3(1.,.66,.3);
  const vec3 COPPER=vec3(.56,.2,.07);
  const vec3 CHAMP= vec3(1.,.69,.39);
  const vec3 IVORY= vec3(1.,.87,.68);

  /* The studio the glass is standing in: a tall softbox, a strip, embers below. */
  vec3 studio(vec3 d){
    vec3 c = mix(vec3(.006,.0035,.0025), vec3(.05,.02,.008), smoothstep(-.5,.9,d.y));
    float key = smoothstep(.34,.1,length((d-normalize(vec3(-.62,.62,.5)))*vec3(1.,.55,1.)));
    float strip = smoothstep(.1,.02,abs(d.x-.78))*smoothstep(.75,.2,abs(d.y-.1))*step(-.2,d.z);
    float back = smoothstep(.55,.05,length(d-normalize(vec3(.25,.15,-1.))));
    float low = smoothstep(-.15,-.95,d.y);
    c += IVORY*key*2.6 + FIRE*strip*1.9 + AMBER*back*.9 + EMBER*low*.55;
    return c;
  }
`;

/** three converts linear to sRGB (and tone maps) only if asked. */
export const OUTPUT = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
