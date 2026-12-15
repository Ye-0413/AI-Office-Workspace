/* All bodies use the same material coordinates. Changing activity bends each
   point into its new surface. A split or return moves those same coordinates
   from one place to another, with a small delay across the wavefront. */
(function (root) {
  'use strict';
  const vertex = `
  precision highp float;
  attribute vec4 samplePoint, dreamPoint, dreamInk;
  uniform vec2 viewport;
  uniform float rest, grid, dye;
  uniform vec4 growth, rhythm, rethink;
  uniform vec3 gaze;
  uniform vec3 base, light, edge, oldBase, oldLight, oldEdge;
  uniform vec4 variation; // profile blend, amount, emerging, gesture
  uniform vec4 motifA, motifB;
  uniform vec4 workA, workB, helpers;
  uniform vec3 origin, destination;
  uniform vec4 behavior; // alert, gesture, dream progress, room amplitude
  uniform vec4 phase;  // local time, personal phase, common pulse, emphasis
  uniform vec4 change; // old surface, new surface, morph, flight
  uniform vec4 paint;  // opacity, pixel ratio, particle radius, original seed
  varying float power, crisp;
  varying vec3 pigment;
  const float TAU = 6.28318530718;
  mat2 rot(float a) {return mat2(cos(a),sin(a),-sin(a),cos(a));}
  vec3 sphere(float u,float v) {
    return vec3(cos(u)*cos(v),sin(v),sin(u)*cos(v));
  }
  vec3 surface(float form,float u,float v,float t,float id) {
    float a=TAU*u, b=TAU*v, twist=t*.26+id;
    vec3 p;
    if(form<0.5) {
      // A travelling compression wave across the latitude rings.
      float lat=asin(v*1.998-.999);
      float band=cos(lat);
      float ripple=sin(4.*a+5.*lat+t*1.1)+.56*cos(7.*a-3.*lat-t*.81);
      float wave=lat+band*(.063*ripple+.061*sin(10.*lat+3.*a+t*.63));
      p=sphere(a+twist,wave)*(.905+.036*ripple*band+.043*sin(8.*lat+2.*a+t));
      p.yz=rot(.15*sin(t*.39))*p.yz;
    } else if(form<1.5) {
      // Trefoil with a moving cross section. The tangent keeps the tube
      // perpendicular to the knot, even as it rolls through a crossing.
      float r=.586+.224*cos(3.*a);
      vec3 c=vec3(r*cos(2.*a),r*sin(2.*a),.36*sin(3.*a));
      vec3 n=vec3(cos(2.*a),sin(2.*a),0.);
      vec3 d=normalize(-.672*sin(3.*a)*n+vec3(-2.*r*sin(2.*a),2.*r*cos(2.*a),1.08*cos(3.*a)));
      vec3 e=normalize(cross(d,n));
      p=c+(.15+.021*sin(a*5.-1.7*t))*(e*cos(b)+cross(e,d)*sin(b));
      p.xy=rot(1.4+t*.11+id)*p.xy;
      p.xz=rot(.30*sin(t*.52+id))*p.xz;
    } else if(form<2.5) {
      // A polar fan of curled sheets, continuously unfolding at its rim.
      float l=6.*a+.55*sin(3.*a+t*.52);
      float r=(.742+.208*cos(l))*sqrt(v);
      float angle=a+1.45*(1.-v)+.19*sin(l)*v+twist;
      p=vec3(r*cos(angle),r*sin(angle),.44*sin(l)*sqrt(v));
      p.yz=rot(.42*sin(t*.35+id))*p.yz;
    } else if(form<3.5) {
      // Helical bands wound around an open torus.
      float q=b+3.*a+t*.75;
      float r=.66+.25*cos(q)+.068*cos(3.*q);
      p=vec3(r*cos(a),r*sin(a),.30*sin(q)+.2*sin(3.*a+t));
      p.xz=rot(twist)*p.xz;
      p.xy=rot(.6)*p.xy;
    } else if(form<4.5) {
      // Rounded lattice, with a small flex in the face as each wave passes.
      p=sphere(a,asin(1.998*v-.999));
      p*=.705/pow(dot(p*p*p*p,p*p*p*p),.125);
      p*=1.+.038*cos(8.*p.z+t*2.);
      p.xz=rot(twist)*p.xz; p.yz=rot(.48+.15*sin(t*.55))*p.yz;
      p.xy=rot(.14)*p.xy;
    } else if(form<5.5) {
      float ring=floor(v*3.);
      float width=fract(v*3.);
      float r=.75+.16*cos(TAU*width);
      p=vec3(r*cos(a),r*sin(a),.16*sin(TAU*width));
      p.yz=rot(.87+.24*sin(t*.75+ring))*p.yz;
      p.xy=rot(ring*2.094+twist)*p.xy;
    } else if(form<6.5) {
      float radius=.65+.18*cos(b)+.12*cos(5.*a+t*.7);
      p=vec3(radius*cos(a),radius*sin(a),.33*sin(b)+.28*sin(a*5.+twist));
      p.xy=rot(twist)*p.xy; p.xz=rot(.4*sin(t*.7))*p.xz;
    } else {
      // One elliptic flow around a parent, not a separate satellite body.
      float phi=a+t*.68;
      float r=1.035+.028*sin(phi*5.+t*1.6)+.045*(v-.5);
      p=vec3(r*cos(phi),r*sin(phi),.032*sin(b));
      if(form>7.5&&form<8.5)p.y+=.092*sin(3.*phi+1.6*t+3.14*step(.5,v));
      if(form>8.5)p.z+=.19*cos(2.*phi+b+t);
      p.yz=rot(1.02+.35*sin(t*.56+id))*p.yz;
      p.xy=rot(id+t*.19)*p.xy;
    }
    return p;
  }
  // Variations share material coordinates. Closed curves are sampled along
  // u with v across a ribbon, a set of veins or a tube cross-section.
  vec3 sculpture(vec4 m,float u,float v,float t,float id) {
    float a=TAU*u,b=TAU*v,s=2.*v-1.,k=m.y;
    float turn=t*.27+id, w=k*a+turn;
    float q=b+k*a-.73*t;
    vec3 p;
    if(m.x<.5){
      // Wind-blown fluted membrane, thin at its tips.
      float l=w+1.8*v+.5*sin(b-turn);
      float r=sqrt(v)*(.77+.205*cos(l));
      float az=a+1.55*(1.-v)+.22*sin(l)*v;
      p=vec3(r*cos(az),r*sin(az),sqrt(v)*.37*sin(l));
    }else if(m.x<1.5){
      // Nested counter-rotating shells with travelling meridians.
      float lat=asin(1.998*fract(2.*v)-.999);
      float outer=step(.5,v);
      float theta=a+.45*sin(3.*lat+turn)+turn*(2.*outer-1.);
      p=sphere(theta,lat)*(.55+.32*outer+.086*cos(4.*lat+w)*cos(lat));
      p.yz=rot(.61-1.22*outer)*p.yz;
    }else if(m.x<2.5){
      // Woven Möbius band. The edge folds back underneath the ribbon.
      float f=.5*(k*2.-3.)*a+turn;
      float r=.67+.304*s*cos(f);
      p=vec3(r*cos(a),r*sin(a),.41*s*sin(f)+.15*cos(w));
    }else if(m.x<3.5){
      // Two chambers breathing through a fine neck.
      float l=sin(a);
      float r=.097+.24*l*l+.043*cos(q+t);
      p=vec3(.685*cos(a)+r*cos(b),.49*sin(2.*a)+r*sin(b),.40*l+.15*cos(q));
    }else if(m.x<4.5){
      // Curled spiral arms, densely packed near the inner rim.
      float arm=floor(u*k);
      float x=fract(u*k);
      float az=TAU*arm/k+3.8*x+.48*s*(1.-x)+.19*sin(b+t);
      float r=.13+.79*x+.058*cos(b);
      p=vec3(r*cos(az),r*sin(az),.28*sin(az*2.-turn)*x+.19*sin(b));
    }else if(m.x<5.5){
      // Alternating plateaus on a single pleated, rounded surface.
      float lat=asin(1.998*v-.999);
      float r=.83+.13*cos(k*lat*2.+.74*t);
      p=sphere(a,lat)*r;
      p.xz=rot(.6*sin(3.*lat+turn))*p.xz;
      p.xz*=1.+.065*cos(w);
    }else if(m.x<6.5){
      // Helical filaments, winding in both directions.
      float f=floor(v*k);
      float c=TAU*fract(v*k);
      float az=TAU*f/k+(u-.5)*(7.+2.*cos(turn))+.08*sin(c);
      float r=.35+.27*cos(a)+.10*cos(c+a);
      p=vec3(r*cos(az),1.41*(u-.5),r*sin(az));
      p.xy=rot(.42)*p.xy;
    }else if(m.x<7.5){
      // A sea nettle with streaming, curled filaments below its bell.
      float x=min(1.,v*1.54), fall=max(0.,(v-.65)/.35);
      float r=sin(2.1*x)*(.78+.087*cos(w))*(1.-.77*fall);
      float az=a+fall*1.75;
      p=vec3(r*cos(az)+.19*fall*sin(8.*fall+t),.62*cos(2.1*x)+.09-.63*fall+.065*sin(w)*x,r*sin(az));
    }else if(m.x<8.5){
      // A scalloped trumpet turns itself inside out.
      float f=3.6*v+.74*sin(turn);
      float r=.58+.27*cos(f)+.095*sin(w+2.*f);
      p=vec3(r*cos(a),r*sin(a),.56*s+.19*cos(w));
      p.yz=rot(.74)*p.yz;
    }else if(m.x<9.5){
      // Interlocking torus knot with variable winding.
      float r=.62+.19*cos(w)+.127*cos(q);
      p=vec3(r*cos(2.*a),r*sin(2.*a),.38*sin(w)+.13*sin(q));
    }else if(m.x<10.5){
      // Tidal fronts rise and fall through a folded square of points.
      p=vec3(1.4*u-.7,1.4*v-.7,.22*cos(a+2.*b+t)+.17*sin(k*a-b-turn));
      p.xy=rot(.73*p.z+.24*sin(turn))*p.xy;
    }else{
      // A radiating iris opens and closes around a hollow centre.
      float az=a+1.54*v+.26*sin(w-b);
      float r=.46+.42*v+.17*(1.-v)*sin(turn*1.63)+.082*cos(w-b);
      p=vec3(r*cos(az),r*sin(az),.38*sin(w+v*2.)*sin(3.141593*v));
    }
    p.xy=rot(m.w*p.z+.1*sin(w+t*.41))*p.xy;
    p.xz=rot(m.z+.25*sin(turn*.87))*p.xz;
    p.yz=rot(.34*cos(turn*1.17+m.w))*p.yz;
    p.xy=rot(id+.18*t+.28*sin(turn*.59)+m.w)*p.xy;
    return p;
  }

  // Children draw on the parent's field. All paths have an open interior
  // and the same centre, including when several pass over the front at once.
  vec3 stream(vec4 m,float u,float v,float t,float id) {
    float a=TAU*u+t*.72,vv=2.*v-1.,b=TAU*v;
    float k=m.y,q=k*a+t*.84;
    float r=.97+.039*vv,z=.033*sin(b);
    if(m.x<.5){ // counter-braids
      r+=.137*cos(q+3.14159*step(.5,v));
      z+=.16*sin(q+3.14159*step(.5,v));
    }else if(m.x<1.5){ // comet tails
      float x=fract(u*2.);
      a=3.141593*floor(u*2.)+1.95*x+t*.93;
      r+=.14*x*x*vv-.085*cos(q);
      z+=.19*sin(a*2.);
    }else if(m.x<2.5){ // wave train
      z+=.29*sin(q+v);
      r+=.09*cos(q);
    }else if(m.x<3.5){ // comb of fine orbits
      r+=.047*(floor(v*k)-.5*(k-1.));
      z+=.19*vv*cos(a);
    }else if(m.x<4.5){ // inward spirals
      float x=fract(u*k);
      r=.29+.80*x+.024*vv;
      a+=.64*x+.08*vv;
      z+=.15*sin(q);
    }else if(m.x<5.5){ // tightly wound coil
      r+=.096*cos(q*3.+b*.34);
      z+=.107*sin(q*3.+b*.34);
    }else if(m.x<6.5){ // swept elliptical sails
      r+=.167*vv*cos(q*.5);
      z+=.32*vv;
    }else{ // broken arcs
      a-=.49*fract(u*k)/k*TAU;
      r+=.084*vv+.058*cos(q);
      z+=.12*sin(q);
    }
    vec3 p=vec3(r*cos(a),r*sin(a),z);
    p.yz=rot(.93+.36*m.z+.23*sin(t*.43+id))*p.yz;
    p.xy=rot(id+t*.23+m.w)*p.xy;
    return p;
  }
  // The live analytic bases continue rotating through a retarget. Carry the
  // mixed surface along a small arc to keep its centre from collapsing.
  vec3 workSurface(float form,float u,float v,float t,float id) {
    if(helpers.w<.5)return surface(form,u,v,t,id);
    vec3 p=vec3(0.);
    if(form>6.5){
      if(helpers.x>0.)p+=helpers.x*surface(7.,u,v,t,id);
      if(helpers.y>0.)p+=helpers.y*surface(8.,u,v,t,id);
      if(helpers.z>0.)p+=helpers.z*surface(9.,u,v,t,id);
    }else{
      if(workA.x>0.)p+=workA.x*surface(0.,u,v,t,id);
      if(workA.y>0.)p+=workA.y*surface(1.,u,v,t,id);
      if(workA.z>0.)p+=workA.z*surface(2.,u,v,t,id);
      if(workA.w>0.)p+=workA.w*surface(3.,u,v,t,id);
      if(workB.x>0.)p+=workB.x*surface(4.,u,v,t,id);
      if(workB.y>0.)p+=workB.y*surface(5.,u,v,t,id);
      if(workB.z>0.)p+=workB.z*surface(6.,u,v,t,id);
    }
    p.xy=rot(workB.w*(.43*p.z+.18*sin(v*TAU+t)))*p.xy;
    return p*(1.+.26*workB.w);
  }
  vec3 carry(vec3 a,vec3 b,float amount,float strand) {
    float bow=amount*(1.-amount);
    vec3 tangent=cross(b-a,vec3(.12*sin(strand),.23*cos(strand),.39));
    return mix(a,b,amount)+bow*tangent;
  }
  // A pair of existing parallels gradually interleaves. Their half-step
  // spacing is retained even when both paths coincide. The row numbers
  // are scaled from the 17 parallels in the 800 x 450 view.
  vec3 restingSurface(float i,float j,float rows,float noise,
      out vec3 colour,out float brightness,out float size){
    float time=rhythm.x;
    float middle=floor(rows*.5);
    float companion=middle-max(2.,floor(rows*.18+.5));
    float primary=1.-step(1.,abs(j-middle-.5));
    float second=1.-step(1.,abs(j-companion-.5));
    float trail=primary*growth.x+second*growth.y;
    float row=mix(j,mix(companion,middle,primary)+.5,trail);
    float lat=asin((row-.5*(rows-1.))/(rows*.522));
    float az=TAU*(i+.5*mod(j,2.)+.095*noise*(1.-trail))/grid
      +time*.112+.23*sin(2.*lat+.145*time);
    float bend=growth.w*sin(2.*az-.17*time+1.32)+.032*cos(3.*az-2.*lat-.13*time);
    vec3 surfacePoint=sphere(az,lat+cos(lat)*bend);
    float pitch=.29+.11*sin(.12*time+.25)+rhythm.y;
    surfacePoint.yz=rot(pitch)*surfacePoint.yz;
    float distanceToLead=abs(j-floor(rethink.w*rows));
    float start=step(.5,distanceToLead)*(2.72+.12*distanceToLead);
    float turn=smoothstep(start,start+1.14,rethink.z);
    float settle=.041*sin((rethink.z-start-1.14)*5.)*
      smoothstep(1.14,1.38,rethink.z-start)*(1.-smoothstep(1.38,2.03,rethink.z-start));
    float roll=growth.z+.07*sin(.14*time)+rethink.x+rethink.y*(turn+settle);
    surfacePoint.xy=rot(roll)*surfacePoint.xy;
    float front=smoothstep(-.56,.7,surfacePoint.z);
    float edgeLight=pow(1.-abs(surfacePoint.z),4.);
    float focus=(1.-smoothstep(.01,.27,distance(surfacePoint.xy,gaze.xy)))*gaze.z*front;
    surfacePoint.xy+=(surfacePoint.xy-gaze.xy)*(.076*focus);
    float lit=pow(.5+.5*cos(2.*az+2.7*lat-.32*time),4.);
    float glint=pow(.5+.5*cos(az-1.3-.79*sin((time-second*rhythm.z)*.45)),10.);
    float changing=smoothstep(.0,.9,rethink.z)*(1.-smoothstep(3.,5.4,rethink.z));
    float arc=changing*exp(-distanceToLead*distanceToLead*.98);
    float shine=changing*exp(-.056*distanceToLead*distanceToLead)
      *pow(max(0.,surfacePoint.x),9.);
    float gap=(j-middle+.8)*17./rows;
    float shadow=rhythm.w*exp(-gap*gap*.05)*(1.-trail);
    float radius=.889+.026*cos(time*TAU/8.4);
    radius*=1.+.024*sin(3.*az+lat*3.-.19*time)+.02*trail-.028*shadow+.016*arc;
    brightness=(.25+.63*front+.14*lit+.24*edgeLight)*(.87+.23*noise)*(1.-.49*shadow)
      +trail*(.12+.49*front+.55*glint)+.27*focus+.39*arc+.73*shine;
    size=.91+.13*lit+.1*edgeLight+trail*(.21+.19*glint)+.12*focus+.23*arc+.21*shine;
    colour=mix(vec3(.25,.59,1.),vec3(.77,.93,1.),.19+.53*lit+.23*noise);
    colour=mix(colour,vec3(.22,.94,.96),second*growth.y);
    colour=mix(colour,vec3(.93,.98,1.),min(1.,primary*growth.x+arc+.75*shine));
    // The shader projects with positive Y up, the gesture uses screen Y.
    return surfacePoint*vec3(radius,-radius,radius);
  }
  void main() {
    float u=samplePoint.x, v=samplePoint.y, noise=samplePoint.z, salt=samplePoint.w;
    float t=phase.x, id=phase.y;
    float lag=(.65*u+.35*noise)*.29;
    float morph=smoothstep(lag,lag+.71,change.z);
    float flight=smoothstep(lag,lag+.71,change.w);
    vec3 frame=mix(origin,destination,flight);
    vec3 p=workSurface(change.y,u,v,t,id);
    if(morph<.999) p=mix(surface(change.x,u,v,t,paint.w),p,morph);
    if(variation.y>0.){
      bool helper=change.y>6.5;
      float key=variation.z>0.?paint.w:id;
      vec3 next=helper?stream(motifA,u,v,t,id):sculpture(motifA,u,v,t,key);
      if(variation.x>0.){
        float sweep=smoothstep(.17*v,.83+.17*v,variation.x);
        vec3 endPoint=helper?stream(motifB,u,v,t,id):sculpture(motifB,u,v,t,key);
        next=carry(next,endPoint,sweep,TAU*u);
      }
      float strength=helper?1.:.935+.061*sin(t*.53+id);
      float amount=variation.z>0.?1.-flight:1.;
      p=carry(p,next,strength*variation.y*amount,TAU*v);
    }
    // Select a stable sparse sub-grid instead of remeshing the sphere
    // at wake-up. The same points can then travel into the working form.
    float selected=1.;
    float current=0.;
    vec3 restColour=vec3(0.);
    float restLight=0.,restSize=1.;
    bool personal=rest>0.&&growth.w>0.;
    if(rest>0.){
      float slow=phase.z*.748;
      float rows=ceil(grid/4.);
      float col=floor(u*grid*2.);
      float row=floor(v*grid);
      float j=floor(row/4.);
      float i=floor(col/2.);
      selected=(1.-step(.5,mod(row,4.)))*(1.-step(.5,mod(col,2.)));
      vec3 bulb;
      if(personal){
        bulb=restingSurface(i,j,rows,noise,restColour,restLight,restSize);
      }else{
        float q=(j+.5)/rows;
        float lat=asin(1.94*q-.97);
        float a=TAU*(i+.5*mod(j,2.)+.12*noise)/grid;
        float az=a+phase.z*(.117+.046*cos(2.8*lat))+.48*sin(2.*lat+slow*.51);
        float wave=sin(2.*az+3.2*lat+slow*.31);
        float swell=.14*wave+.065*sin(3.*az-4.*lat-slow*.43);
        float r=.889+.028*cos(slow)+.04*wave*cos(lat);
        bulb=sphere(az,lat+swell*cos(lat))*r;
        bulb.yz=rot(.47+.21*sin(slow*.24))*bulb.yz;
        bulb.xy=rot(.35+.37*sin(slow*.187))*bulb.xy;
        current=.5+.5*sin(3.*az+6.*lat+slow*.62);
      }
      p=mix(p,bulb,rest);
    }
    float transition=sin(3.141593*min(morph,flight));
    // A shared beat ties independent work clocks together. The crest
    // travels through each form once per breath, without linking unrelated tasks.
    float beat=pow(max(0.,cos(phase.z*.88)),12.);
    float pulse=(sin(phase.z)*.014-.032*beat)*behavior.w*(1.-rest);
    float accent=.63+.37*sin(t*1.92+id);
    if(behavior.y==1.)p.xy=rot(.26*variation.w*sin(2.*t+p.z*3.))*p.xy;
    if(behavior.y==2.)p*=1.-.12*accent*variation.w;
    if(behavior.y==3.)p=mix(p,surface(4.,u,v,t,id),variation.w*(.42+.16*sin(t*1.6)));
    p*=1.+pulse+.029*(1.-rest)*sin(1.76*t+id)+.057*phase.w+.076*transition;
    float haze=smoothstep(.88,1.,salt);
    float dust=(1.-rest)*haze*(.06+.26*noise)*(.68+.32*sin(2.*t+salt*451.));
    p+=vec3(cos(447.*noise+t),sin(113.*salt-t),cos(21.*salt))*(dust+.105*transition*noise);
    if(behavior.x==2.) {
      float fracture=sign(p.x+.24*p.y-.042*sin(15.*p.y));
      p.xy+=vec2(.082,-.044)*fracture;
    }
    vec2 delta=destination.xy-origin.xy;
    vec2 path=frame.xy+vec2(-delta.y,delta.x)*(.11*sin(flight*3.141593));
    float projection=1./(1.-.115*p.z);
    vec2 pt=path+frame.z*vec2(p.x,-p.y)*projection;
    float crest=pow(max(0.,cos(v*32.+2.6*sin(TAU*u*3.+t)+t*1.33)),8.);
    float flicker=.78+.22*sin(21.*noise+t*1.24+2.5*v);
    float depth=clamp(.62+.59*p.z,.13,1.);
    float glint=pow(max(0.,cos(v*10.7+2.45*sin(u*TAU+t*.39)+t*.51+id)),4.);
    float heat=clamp(.14+.48*depth+.31*crest+.13*noise,0.,1.);
    power=paint.x*(.45+.73*noise)*(.44+.93*depth)*(.7+crest*.65)*flicker;
    power*=mix(1.,.45,haze)*(1.+.6*phase.w+.28*transition+.28*beat);
    // A legible meshed surface for work. The front highlights travel
    // across the same pinpoints that are visible in the resting field.
    float detailed=step(50.,grid);
    crisp=mix(.68*detailed,1.,rest);
    power*=1.+detailed*(.28*crest-.02);
    if(rest>0.){
      glint=mix(glint,.24+.68*current,rest);
      heat=mix(heat,clamp(.38+.26*current+.31*depth+.12*noise,0.,1.),rest);
      float lightness=(.28+.76*smoothstep(-.48,.62,p.z))*(.6+.31*current+.21*noise);
      if(personal)lightness=restLight;
      power=mix(power,paint.x*lightness*selected,rest);
    }
    if(change.y>6.5){
      power*=.53+1.12*pow(.5+.5*cos(2.*TAU*u-t*2.1),3.);
      heat=min(1.,heat+.13);
    }
    // Colour travels in narrow fronts over material coordinates. At the
    // midpoint some particles still belong to the source while others have
    // reached the new hue. Repositioning never restarts this wave.
    pigment=mix(mix(base,edge,glint),light,heat*heat);
    if(dye<1.){
      float front=.5+.27*sin(TAU*u+1.5*sin(6.*v)+id)+.17*cos(8.*v-id)+.1*(salt-.5);
      float begin=.71*front;
      float arrival=smoothstep(begin,begin+.29,dye);
      vec3 prior=mix(mix(oldBase,oldEdge,glint),oldLight,heat*heat);
      pigment=mix(prior,pigment,arrival);
    }
    if(personal)pigment=mix(pigment,restColour,rest);
    // Preserve the session hue even during an alert. A few bright facets
    // pair with the immediate, high-contrast status text.
    if(behavior.x>0.&&salt<.15){
      pigment=behavior.x>1.5?vec3(1.,.095,.066):vec3(1.,.58,.07);
      power*=1.55;
    }
    float activeSize=mix(paint.z,clamp(frame.z*.021,2.7,4.95),detailed);
    float scale=mix(activeSize*(.71+noise*.54+.12*crest),clamp(frame.z*.015,2.35,4.6)*(personal?restSize:.87+.32*noise+.12*current),rest);
    float diameter=scale*projection;
    if(behavior.z>0.){
      // One trajectory per dot. The stagger closes at both ends, so the
      // entire dream replaces the sphere and returns without a second layer.
      float k=behavior.z;
      float arc=k*(1.-k);
      float flow=k+arc*(.54*sin(TAU*v+u*3.)+.26*(noise-.5));
      vec2 route=dreamPoint.xy-pt;
      vec2 normal=vec2(-route.y,route.x);
      pt+=route*flow+normal*arc*(.63+.38*p.z);
      power=mix(power*dreamInk.a,dreamPoint.w*paint.x,flow);
      pigment=mix(pigment,dreamInk.rgb,flow);
      diameter=mix(diameter,dreamPoint.z,flow);
      crisp=mix(crisp,.86,flow);
    }
    gl_Position=vec4(pt/viewport*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
    gl_PointSize=max(1.6,paint.y*diameter);
  }`;
  const fragment = `
  precision mediump float;
  varying float power, crisp;
  varying vec3 pigment;
  void main() {
    vec2 q=gl_PointCoord*2.-1.;
    float r=dot(q,q);
    float soft=.90*exp(-10.*r)+.142*exp(-3.5*r);
    float point=1.-smoothstep(.105,.47,r);
    float a=power*mix(soft,point,crisp);
    gl_FragColor=vec4(pigment,min(1.,a));
  }`;
  const jarvis=root.OfficeJarvisColors.create().get(null);
  const tint=(a,b,f)=>a.map((c,i)=>c+(b[i]-c)*f);
  // Uniform surface grids, with a very small independent jitter for each dot.
  function points(rows) {
    const columns=rows*2, data=new Float32Array(rows*columns*4);
    let state=5107, i=0;
    const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      data[i++]=(x+random()*.22)/columns;
      data[i++]=(y+.38+random()*.24)/rows;
      data[i++]=random();data[i++]=random();
    }
    return data;
  }
  function makeProgram(gl) {
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    const location={};
    for(const name of ['growth','rhythm','rethink','gaze'])location[name]=gl.getUniformLocation(program,name);
    for(const name of ['dye','oldBase','oldLight','oldEdge','workA','workB','helpers','grid','rest','motifA','motifB','variation','base','edge','light','behavior','origin','destination','phase','change','paint','viewport'])location[name]=gl.getUniformLocation(program,name);
    const buffers=new Map();
    const attr=gl.getAttribLocation(program,'samplePoint');
    const target=gl.getAttribLocation(program,'dreamPoint');
    const ink=gl.getAttribLocation(program,'dreamInk');
    const stream=root.OfficeDreamMorph.create(),storyBuffer=gl.createBuffer();
    const rowsFor=(radius,child)=>child?(radius>100?25:16)
      :radius>190?112:radius>130?88:radius>95?68:radius>66?52:radius>44?38:28;
    // Each mesh is uploaded once. The idle index buffer references exactly
    // the same vertices that will still be there on the first active frame.
    function mesh(rows) {
      if(!buffers.has(rows)){
        const buffer=gl.createBuffer(),indices=gl.createBuffer();
        const coordinates=points(rows);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,coordinates,gl.STATIC_DRAW);
        const subset=[];
        for(let y=0;y<rows;y+=4)for(let x=0;x<2*rows;x+=2)subset.push(y*2*rows+x);
        const sleepingCount=subset.length;
        if(rows>=50)for(let y=2;y<rows;y+=4)for(let x=0;x<2*rows;x+=2)subset.push(y*2*rows+x);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(subset),gl.STATIC_DRAW);
        // Lay out matching material coordinates for the dynamic dream
        // buffer. The first samples are the exact resting vertices.
        const homes=rows>=50?new Float32Array(subset.length*4):coordinates;
        if(rows>=50)subset.forEach((index,i)=>{
          for(let k=0;k<4;k++)homes[4*i+k]=coordinates[index*4+k];
        });
        buffers.set(rows,{buffer,indices,sleepingCount,count:subset.length,homes});
      }
      return buffers.get(rows);
    }
    function draw(bodies,palette,clock,w,h,ratio,pose){
      gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,palette==='ink'?gl.ONE_MINUS_SRC_ALPHA:gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(location.viewport,w,h);
      if(pose){
        gl.uniform4fv(location.growth,pose.surface);
        gl.uniform4fv(location.rhythm,pose.timing);
        gl.uniform4fv(location.rethink,pose.turn);
        gl.uniform3fv(location.gaze,pose.gaze);
      }else gl.uniform4f(location.growth,0,0,0,0);
      const amplitude=bodies.some(b=>b.kind==='wait'||b.kind==='error') ? .7 : 1;
      gl.enableVertexAttribArray(attr);
      for(const body of bodies) {
        const {from,to,morph,flight,kind}=body;
        const sleeping=body.id===null;
        const travel=flight*flight*(3-2*flight);
        const rest=sleeping?travel:body.wasResting?1-travel:0;
        gl.uniform1f(location.rest,rest);
        const motion=body.sourceMotion||body;
        const score=root.OfficeJarvisMotion.sample(motion.elapsed,motion.seed,!!body.child,motion.score,motion.epoch);
        gl.uniform4fv(location.motifA,score.from);
        gl.uniform4fv(location.motifB,score.to);
        // Give a new activity a moment to reveal its own silhouette, then
        // rejoin the uninterrupted local score without replaying the intro.
        const accent=body.work?.focus[0]??0;
        gl.uniform4f(location.variation,score.blend,rest===1?0:score.amplitude*(1-.94*accent),body.sourceMotion?1:0,body.gestureMix||0);
        const weights=body.work?.shape;
        if(weights&&weights[body.form]<1){
          const q=1-weights.reduce((sum,n)=>sum+n*n,0);
          gl.uniform4f(location.workA,weights[0],weights[1],weights[2],weights[3]);
          gl.uniform4f(location.workB,weights[4],weights[5],weights[6],q);
          gl.uniform4f(location.helpers,weights[7],weights[8],weights[9],1);
        }else gl.uniform4f(location.helpers,0,0,0,0);
        const {base,light,edge}=body.color||jarvis;
        const dye=body.colorMix??1;
        gl.uniform1f(location.dye,dye);
        if(dye<1){
          const prior=body.fromColor||jarvis;
          gl.uniform3fv(location.oldBase,prior.base);
          gl.uniform3fv(location.oldLight,prior.light);
          gl.uniform3fv(location.oldEdge,prior.edge);
        }
        const alert=kind==='error'?2:kind==='wait'?1:0;
        const dream=body.dream;
        gl.uniform3fv(location.edge,edge);
        gl.uniform3fv(location.base,base);gl.uniform3fv(location.light,light);
        gl.uniform3f(location.origin,from.x,from.y,from.r);
        gl.uniform3f(location.destination,to.x,to.y,to.r);
        gl.uniform4f(location.phase,body.time,body.seed,body.pulseTime??(body.silent?3:clock),.35*Math.sin(Math.PI*body.emphasis));
        gl.uniform4f(location.change,body.oldForm,body.form,morph,flight);
        const previous=rowsFor(from.r,body.child),current=rowsFor(to.r,body.child);
        const r=from.r+(to.r-from.r)*travel;
        // Changing mesh density at the start of a split used to replace
        // every point in one frame. Blend both samplings along the same path.
        function project(rows,weight){
          if(weight<=0)return;
          gl.uniform1f(location.grid,rows);
          const size=body.child?Math.max(2.8,Math.min(5,r*.036)):Math.max(3.1,Math.min(7,2.9*r/rows));
          const density=Math.min(1,Math.max(.75,Math.pow(r/rows,1.38)*.42));
          gl.uniform4f(location.paint,body.opacity*weight*(density+(1-density)*rest)*(palette==='ink' ? .89 : 1),ratio,size,body.priorSeed);
          const {buffer,indices,count,sleepingCount,homes}=mesh(rows);
          const story=dream?.strength>0?stream.pack(dream,homes,w,h,clock):null;
          gl.uniform4f(location.behavior,alert,body.lastGesture||0,story?dream.strength:0,amplitude);
          if(story){
            const stride=root.OfficeDreamMorph.stride*4;
            gl.bindBuffer(gl.ARRAY_BUFFER,storyBuffer);
            gl.bufferData(gl.ARRAY_BUFFER,story.points,gl.STREAM_DRAW);
            gl.vertexAttribPointer(attr,4,gl.FLOAT,false,stride,0);
            gl.enableVertexAttribArray(target);
            gl.vertexAttribPointer(target,4,gl.FLOAT,false,stride,16);
            gl.enableVertexAttribArray(ink);
            gl.vertexAttribPointer(ink,4,gl.FLOAT,false,stride,32);
            gl.drawArrays(gl.POINTS,0,story.count);
            gl.disableVertexAttribArray(target);
            gl.disableVertexAttribArray(ink);
            return;
          }
          gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
          gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
          if(rest===1||rows>=50){
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
            gl.drawElements(gl.POINTS,rest===1?sleepingCount:count,gl.UNSIGNED_SHORT,0);
          }else gl.drawArrays(gl.POINTS,0,rows*rows*2);
        }
        if(previous!==current&&flight<1){
          project(previous,1-travel);project(current,travel);
        }else project(current,1);
      }
    }
    return {draw,dispose(){gl.deleteBuffer(storyBuffer);for(const b of buffers.values()){gl.deleteBuffer(b.buffer);gl.deleteBuffer(b.indices);}gl.deleteProgram(program);}};
  }

  // Keep an actual animated spatial form on displays with WebGL disabled.
  // Project the same 17 parallels as the small WebGL view. The fifth slot
  // selects a tint without constructing a CSS colour for each idle point.
  function canvasRest(out,{surface:[seam,echo,roll,bend],timing:[t,pitch,delay,depth],turn:[axis,delta,age,lead],gaze:[gx,gy,look]},coords){
    const {sin,cos,PI}=Math,step=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
    const tilt=.29+.11*sin(.12*t+.25)+pitch,ct=cos(tilt),st=sin(tilt);
    const radius=.889+.026*cos(t*2*PI/8.4);
    for(let j=0,n=0;j<17;j++){
      const primary=j===8||j===9,trail=primary?seam:j===5||j===6?echo:0;
      const lat=Math.asin((j-8+((primary?8.5:5.5)-j)*trail)/(17*.522));
      const dist=Math.abs(j-Math.floor(lead*17)),start=dist?2.72+.12*dist:0;
      const angle=roll+.07*sin(.14*t)+axis+delta*step((age-start)/1.14);
      const ca=cos(angle),sa=sin(angle),arc=step(age/.9)*(1-step((age-3)/2.4))*Math.exp(-dist*dist);
      const shadow=depth*Math.exp(-.05*(j-7.2)**2)*(1-trail);
      for(let i=0;i<68;i++,n+=5){
        const noise=coords[(j*68+i)*4+2];
        const az=2*PI*(i+.5*(j%2)+.095*noise*(1-trail))/68+t*.112+.23*sin(2*lat+.145*t);
        const v=lat+cos(lat)*(bend*sin(2*az-.17*t+1.32)+.032*cos(3*az-2*lat-.13*t));
        const a=cos(az)*cos(v),b=sin(v),c=sin(az)*cos(v),y=b*ct-c*st,z=c*ct+b*st;
        const u=a*ca-y*sa,w=a*sa+y*ca,front=step((z+.56)/1.26);
        const focus=look*front*step((.27-Math.hypot(u-gx,w-gy))/.26);
        const r=radius*(1+.024*sin(3*az+3*lat-.19*t)+.02*trail-.028*shadow+.016*arc);
        const p=r/(1-.115*z*r),glint=(.5+.5*cos(az-1.3-.79*sin((t-(primary?0:delay))*.45)))**10;
        out[n]=(u+.076*focus*(u-gx))*p;
        out[n+1]=(w+.076*focus*(w-gy))*p;
        out[n+2]=1+.32*trail+.12*focus+.23*arc;
        out[n+3]=Math.min(1,(.25+.63*front+.24*(1-Math.abs(z))**4)*(.87+.23*noise)*(1-.49*shadow)
          +trail*(.12+.49*front+.55*glint)+.27*focus+.39*arc);
        out[n+4]=noise<arc?1:noise<trail?(primary?1:2):0;
      }
    }
  }
  function fallback(canvas) {
    const ctx=canvas.getContext('2d');
    const coords=points(27),stream=root.OfficeDreamMorph.create();
    const home=new Float32Array(17*68*5),tones=[[.47,.74,1],[.93,.98,1],[.22,.94,.96]];
    const inks=tones.map(c=>'rgb('+c.map(v=>Math.round(255*v)).join(',')+')');
    return {dispose(){},draw(bodies,palette,clock,w,h,ratio,pose) {
      ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,w,h);
      let projected=false;
      for(const b of bodies){
        const {from,to,flight,time,form}=b;
        const travel=flight*flight*(3-2*flight);
        const rest=pose?(b.id===null?travel:b.wasResting?1-travel:0):0;
        if(rest&&!projected){canvasRest(home,pose,coords);projected=true;}
        const x=from.x+(to.x-from.x)*flight, y=from.y+(to.y-from.y)*flight;
        const radius=from.r+(to.r-from.r)*flight;
        const {from:a0,to:a1,blend,amplitude}=root.OfficeJarvisMotion.sample(b.elapsed,b.seed,!!b.child,b.score,b.epoch);
        const tilt=b.seed+time*.19;
        const ca=Math.cos(tilt),sa=Math.sin(tilt);
        const color=b.color||jarvis,prior=b.fromColor||jarvis,amount=b.colorMix??1;
        const rgb=c=>'rgb('+tint(c.base,c.light,.38).map(v=>Math.round(v*255)).join(',')+')';
        const start=rgb(prior),end=rgb(color);
        ctx.fillStyle=end;
        const story=b.dream?.strength>0?stream.pack(b.dream,coords,w,h,clock):null;
        const population=story?.count??(rest===1?home.length/5:coords.length/4);
        for(let index=0;index<population;index++) {
          const i=index*4%coords.length;
          if(amount<1)ctx.fillStyle=coords[i+3]<amount?end:start;
          const a=coords[i]*Math.PI*2+time*.18, v=coords[i+1]*2-1;
          const wave=(b.work?b.work.shape.reduce((sum,w,i)=>sum+w*Math.sin((i+2)*a+time+v*5),0):Math.sin((form+2)*a+time+v*5)), z=Math.sqrt(1-v*v);
          const ripple=m=>Math.cos(a*m[1]+v*m[0]*.35+time*.69+m[2])+m[3]*Math.sin(a*2-time);
          const deviation=(ripple(a0)*(1-blend)+ripple(a1)*blend)*amplitude;
          const r=radius*(.81+.13*wave+.14*deviation);
          ctx.globalAlpha=b.opacity*(.52+.36*z*Math.sin(a));
          const size=Math.max(1,radius/105)*(1+coords[i+2]);
          const dx=b.child?radius*(1+.03*v+.084*deviation)*Math.cos(a):r*z*Math.cos(a);
          const dy=b.child?radius*(.57*Math.sin(a)+.081*deviation):r*(v+.09*wave);
          let px=x+ca*dx-sa*dy,py=y+ca*dy+sa*dx,d=size;
          let tone;
          if(rest){
            const k=index*5%home.length;
            px+=rest*(x+radius*home[k]-px);py+=rest*(y+radius*home[k+1]-py);
            d+=rest*(Math.max(1.15,Math.min(2.3,radius*.009))*home[k+2]-d);
            ctx.globalAlpha=ctx.globalAlpha*(1-rest)+(index*5<home.length?rest*b.opacity*home[k+3]:0);
            if(coords[i+3]<rest){tone=tones[home[k+4]];ctx.fillStyle=inks[home[k+4]];}
            else if(amount>=1)ctx.fillStyle=end;
          }
          if(story){
            const k=b.dream.strength,j=index*root.OfficeDreamMorph.stride,data=story.points;
            const tx=data[j+4]-px,ty=data[j+5]-py,arc=.65*k*(1-k);
            px+=k*tx-arc*ty;py+=k*ty+arc*tx;
            d+=k*(data[j+6]*.51-d);
            ctx.globalAlpha=Math.min(1,ctx.globalAlpha*data[j+11]*(1-k)+data[j+7]*b.opacity*k);
            const c=coords[i+3]<amount?color:prior;
            ctx.fillStyle='rgb('+c.base.map((v,n)=>Math.round(255*((tone?.[n]??(v*.62+c.light[n]*.38))*(1-k)+data[j+8+n]*k))).join(',')+')';
          }
          ctx.fillRect(px,py,d,d);
        }
      }
    }};
  }

  function create(host,invalidate) {
    let canvas=document.createElement('canvas'), gl,engine,width=1,height=1,dpr=1;
    try{
      gl=canvas.getContext('webgl',{antialias:false,alpha:true,depth:false,premultipliedAlpha:true,powerPreference:'low-power'});
      if(gl)engine=makeProgram(gl);
    }catch(error){
      console.warn('Jarvis WebGL unavailable',error.message);
      canvas=document.createElement('canvas');gl=null;
    }
    if(!engine)engine=fallback(canvas);
    canvas.setAttribute('aria-hidden','true');
    canvas.dataset.engine=gl?'webgl':'canvas';
    host.prepend(canvas);
    function lost(event){event.preventDefault();}
    function restore(){engine=makeProgram(gl);invalidate();}
    canvas.addEventListener('webglcontextlost',lost);
    canvas.addEventListener('webglcontextrestored',restore);
    return {
      resize(w,h,scale){
        width=w;height=h;dpr=Math.min(2,scale,Math.sqrt(3700000/(w*h)));
        canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
      },
      draw(bodies,palette,clock,pose){if(!gl?.isContextLost())engine.draw(bodies,palette,clock,width,height,dpr,pose);},
      destroy(){
        canvas.removeEventListener('webglcontextlost',lost);canvas.removeEventListener('webglcontextrestored',restore);
        engine.dispose();canvas.remove();
      }
    };
  }
  root.OfficeJarvisParticles=Object.freeze({create});
})(window);
