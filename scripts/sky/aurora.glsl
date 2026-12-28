float ridge(float x){return .885-.075*fbm3(vec2(x*3.2+4.,2.))-.05*n2(vec2(x*9.+1.,7.))-.012*n2(vec2(x*46.,3.))+.05*smoothstep(.0,.4,abs(x-.12));}
float curtain(vec2 q){ // where light falls on the ground plan of the sky
  q+=.55*vec2(fbm3(q*.55+orb(.22,1.,0.)),fbm3(q*.55+8.+orb(.22,1.,2.)))-.3;
  float n=fbm3(q*vec2(.75,.42)+orb(.16,1.,1.)+3.);
  float r=1.-abs(2.*n-.86)*4.6;return pow(clamp(r,0.,1.),2.2);}
vec3 aurora(vec2 p){ // p.y is height over the horizon
  vec3 rd=normalize(vec3(p.x*1.15+.1,p.y*1.2+.06,1.));vec3 c=vec3(0);float jit=h2(gl_FragCoord.xy)*1.;
  float avg=0.;
  for(int i=0;i<56;i++){float f=(float(i)+jit)/56.;float h=.62+.75*f*f+.12*f;vec2 q=rd.xz*(h/rd.y);
    float d=curtain(q*.62)*(.18+.75*n2(q*vec2(15.,1.6)+orb(.35,1.,0.))+.55*n2(q*vec2(38.,2.)+orb(.5,1.,2.)));
    avg=mix(avg,d,.45);
    vec3 col=mix(vec3(.10,1.,.55),vec3(.12,.62,.85),smoothstep(.1,.45,f));col=mix(col,vec3(.62,.2,.85),smoothstep(.4,.95,f));
    c+=col*avg*exp(-f*2.6)*smoothstep(0.,.06,f);}
  return c*.092*smoothstep(-.02,.22,p.y);}
vec3 heaven(vec2 p){float y=1.-p.y;vec3 c=mix(vec3(.030,.075,.105),vec3(.008,.014,.036),smoothstep(0.,.75,y));
  vec3 a=aurora(vec2(p.x,y));return c+sky(p)*.9*(1.-.5*clamp(a.g,0.,1.))+a;}
vec3 scene(vec2 p){
  float shore=.915;vec3 c;
  if(p.y<shore){float r=ridge(p.x);c=heaven(p);
    float far=.87-.06*fbm3(vec2(p.x*2.4+20.,5.))-.02*n2(vec2(p.x*20.,9.));
    vec3 g=min(far,r)<p.y?aurora(vec2(p.x,.35)):vec3(0);
    c=mix(c,vec3(.018,.045,.06)+g*.05,cover(far-p.y)*.92);
    c=mix(c,vec3(.006,.014,.02)+g*.012*n2(p*60.),cover(r-p.y));
  }else{float d=p.y-shore;float z=.05/(d+.012);
    float w=(n2(vec2(p.x*z*9.,z*26.)+orb(.5,1.,0.))-.5)+.5*(n2(vec2(p.x*z*21.,z*60.)+orb(.7,1.,2.))-.5);
    vec2 q=vec2(p.x+w*.012*(1.+d*4.),shore-d*1.05-abs(w)*.10*(.3+d));
    float r=ridge(q.x);c=heaven(q);c=mix(c,vec3(.006,.014,.02),cover(r-q.y));
    c*=mix(.72,.16,smoothstep(0.,.62,d));c+=vec3(.01,.03,.035)*exp(-d*30.);}
  // a spit of land with the figure
  float land=1.072+.012*pow(abs(p.x+.13)*3.,1.5)-.012*n2(vec2(p.x*13.,1.))-.004*n2(vec2(p.x*70.,5.));
  float low=1.096-.030*smoothstep(-.30,.10,p.x)+.012*n2(vec2(p.x*9.,4.))-.03*smoothstep(.0,.2,p.x);
  float L=max(land-p.y,p.y-low);c=mix(c,vec3(.004,.008,.012),cover(L));
  float fy=1.072-.012*n2(vec2(-.13*13.,1.))-.004*n2(vec2(-.13*70.,5.))+.002;
  c=mix(c,vec3(.003,.006,.010),cover(person(vec2(p.x+.13,fy-p.y)/.058)*.058));
  vec2 m=vec2(p.x+.13+.0035*sin(p.y*420.+TAU*T*3.),p.y-1.103);
  if(m.y>0.)c=mix(c,vec3(.004,.010,.014),cover(person(vec2(m.x,m.y+.0)/.058)*.058)*.7);
  return c;}
