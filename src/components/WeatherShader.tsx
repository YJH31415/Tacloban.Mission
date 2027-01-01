import {useEffect,useRef} from 'react';

type Props={sunX:number;sunY:number;sunVisible:boolean;moonX:number;moonY:number;moonVisible:boolean;moonIllumination:number;cloud:number;wind:number;windX:number;windY:number;layer:'clouds'|'surface';wave:number;wavePeriod:number;rain:boolean;storm:boolean;daylight:number;twilight:number;};

const vertex=`#version 300 es
in vec2 position;
out vec2 uv;
void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}
`;

const fragment=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 outColor;
uniform vec2 resolution;
uniform float time;
uniform vec2 sunPos;
uniform float sunVisible;
uniform vec2 moonPos;
uniform float moonVisible;
uniform float moonIllumination;
uniform float cloudCover;
uniform float windSpeed;
uniform float windX;
uniform float windY;
uniform float layerMode;
uniform float waveHeight;
uniform float wavePeriod;
uniform float rain;
uniform float storm;
uniform float daylight;
uniform float twilight;

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,-1.2,1.2,1.6);for(int i=0;i<5;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}
float cloudDensityAt(vec2 p,float t){float aspect=resolution.x/max(1.,resolution.y);vec2 cp=vec2(p.x*aspect*1.45,p.y*2.25);float speed=clamp(.18+windSpeed*.012,.18,.95);vec2 drift=vec2(windX,windY)*t*(.0085*speed);vec2 morph=vec2(sin(t*.025+cp.y)*.035,cos(t*.019+cp.x)*.025)*(0.35+speed*.65);float shape=fbm(cp*3.2+drift+morph);float detail=fbm(cp*11.+drift*2.4+morph*2.);float amount=smoothstep(.025,.92,cloudCover);float threshold=mix(.91,.60,amount);float d=smoothstep(threshold-.12,threshold+.18,shape*.76+detail*.24)*amount;return d*smoothstep(.49,.57,p.y)*(1.-smoothstep(.88,.98,p.y));}
float water(vec2 p,float t){float a=sin(p.x*20.+t*1.1+sin(p.y*13.-t*.7)*1.4);float b=sin(p.x*43.-p.y*19.-t*1.7);float c=sin(p.x*87.+p.y*54.+t*2.1);float n=fbm(p*vec2(22.,55.)+vec2(t*.18,-t*.1));return a*.42+b*.2+c*.08+(n-.5)*.8;}

// Walter et al. (2007): GGX microfacet distribution + Smith masking.
// Schlick approximation: F = F0 + (1-F0)(1-cos(theta))^5.
const float PI=3.14159265359;
float distributionGGX(float nDotH,float alpha){
 float a2=alpha*alpha;
 float d=nDotH*nDotH*(a2-1.)+1.;
 return a2/max(PI*d*d,1e-6);
}
float geometrySchlickGGX(float nDotV,float k){
 return nDotV/max(nDotV*(1.-k)+k,1e-6);
}
float geometrySmith(float nDotV,float nDotL,float roughness){
 float r=roughness+1.;
 float k=(r*r)/8.;
 return geometrySchlickGGX(nDotV,k)*geometrySchlickGGX(nDotL,k);
}
float fresnelSchlick(float cosTheta,float f0){
 return f0+(1.-f0)*pow(1.-clamp(cosTheta,0.,1.),5.);
}
float microfacetSpecular(vec3 n,vec3 v,vec3 l,float roughness,float f0){
 vec3 h=normalize(v+l);
 float nDotV=max(dot(n,v),1e-4);
 float nDotL=max(dot(n,l),0.);
 float nDotH=max(dot(n,h),0.);
 float vDotH=max(dot(v,h),0.);
 float alpha=max(roughness*roughness,.002);
 float d=distributionGGX(nDotH,alpha);
 float g=geometrySmith(nDotV,nDotL,roughness);
 float f=fresnelSchlick(vDotH,f0);
 return d*g*f/max(4.*nDotV*nDotL,1e-4);
}
void main(){
 vec2 p=uv;float aspect=resolution.x/max(1.,resolution.y);float t=time;
 vec3 col=vec3(0.);float alpha=0.;
 // Volumetric-looking cloud field: multi-scale density, warped edges and self-shadow.
 if(layerMode<.5 && p.y>.49){
   vec2 cp=vec2(p.x*aspect*1.45,p.y*2.25);
   float speed=clamp(.15+windSpeed*.018,.15,1.35);
   vec2 drift=vec2(windX,windY)*t*(.018*speed);
   vec2 morph=vec2(sin(t*.025+cp.y)*.035,cos(t*.019+cp.x)*.025)*(0.35+speed*.65);
   float warp=fbm(cp*2.1+drift+morph);
   float broad=fbm(cp*3.2+drift+warp*.7+morph);
   float detail=fbm(cp*11.0+drift*2.4+morph*2.);
   float amount=smoothstep(.025,.92,cloudCover);
   float coverage=mix(.91,.60,amount);
   float density=smoothstep(coverage-.12,coverage+.18,broad*.76+detail*.24);
   density*=smoothstep(.49,.57,p.y)*(1.-smoothstep(.88,.98,p.y));
   density*=amount;
   float underside=fbm(cp*5.0+drift+vec2(.0,.12));
   float light=clamp(.38+ (sunPos.x-p.x)*.5 +(sunPos.y-p.y)*.22,0.,1.);
   float silver=pow(max(0.,light),2.2)*.45;
   vec3 cloudColor=mix(vec3(.20,.25,.34),vec3(.98,.99,1.),clamp(.30+daylight*.42+silver+underside*.24-rain*.18-storm*.2,0.,1.));
   vec3 warmCloud=mix(vec3(1.0,.22,.12),vec3(1.0,.66,.39),.55+daylight*.25);
   cloudColor=mix(cloudColor,warmCloud,twilight*.72);
   float edge=smoothstep(.025,.40,density);
   col=cloudColor;alpha=edge*(.10+amount*.66);
   float halo=exp(-abs(broad-coverage)*18.)*sunVisible*(.10+twilight*.28);
   col+=mix(vec3(1.,.78,.55),vec3(1.,.30,.12),twilight)*halo;
 }
 // Ocean surface overlays the original coastline illustration without changing shoreline geometry.
 if(layerMode>.5 && p.y>.255 && p.y<.505){
   vec2 q=vec2(p.x*aspect,p.y*2.0);
   float h=water(q,t*(.75+wavePeriod*.035));
   float hx=water(q+vec2(.003,0.),t*(.75+wavePeriod*.035))-h;
   float hy=water(q+vec2(0.,.003),t*(.75+wavePeriod*.035))-h;
   vec3 normal=normalize(vec3(-hx*2.8,-hy*2.1,1.));
   float depth=smoothstep(.255,.505,p.y);
   vec3 deep=mix(vec3(.012,.075,.13),vec3(.035,.27,.34),daylight);
   deep=mix(deep,mix(vec3(.18,.075,.085),vec3(.70,.28,.16),depth),twilight*.72);
   deep=mix(deep,vec3(.018,.055,.09),1.-daylight);
   float foam= smoothstep(.58,.88,fbm(q*vec2(34.,82.)+vec2(t*.24,-t*.13)))*waveHeight;
   vec3 viewDir=normalize(vec3((.5-p.x)*.7,.25,1.));
   vec3 sunDir=normalize(vec3((sunPos.x-p.x)*1.5,(.5-sunPos.y)*1.4,.7));
   // Air/water Fresnel F0 ~= 0.0204; roughness broadens with wave state.
   float waterRoughness=mix(.075,.30,waveHeight);
   float spec=microfacetSpecular(normal,viewDir,sunDir,waterRoughness,.0204)*max(dot(normal,sunDir),0.);
   float glitter=pow(max(0.,dot(normal,sunDir)),mix(55.,12.,waveHeight))*hash(floor(q*vec2(210.,420.)+t*2.));
   float ripple=fbm(q*vec2(72.,145.)+vec2(t*.35,-t*.2));
   float shadow=cloudDensityAt(vec2(p.x+(sunPos.x-.5)*(.72-p.y)*.75,.68+(sunPos.y-.5)*.10),t);
   float shadowStrength=shadow*sunVisible*(.30+daylight*.22);
   vec3 waterCol=deep+vec3(.015,.09,.08)*(ripple-.45)+vec3(.08,.14,.12)*foam;
   waterCol*=1.-shadowStrength;
   vec3 reflectionTint=mix(vec3(.72,.82,1.),vec3(1.,.34,.16),twilight);
   waterCol+=reflectionTint*(spec*2.2+glitter*.42)*sunVisible;
   // Lunar reflection follows the same normal/view/reflection model as sunlight, with independent lunar inputs.
   vec3 moonDir=normalize(vec3((moonPos.x-p.x)*1.5,(.5-moonPos.y)*1.4,.7));
   float moonSpec=microfacetSpecular(normal,viewDir,moonDir,waterRoughness,.0204)*max(dot(normal,moonDir),0.);
   float moonGlitter=pow(max(0.,dot(normal,moonDir)),mix(55.,12.,waveHeight))*hash(floor(q*vec2(210.,420.)+t*2.37));
   float moonCloud=cloudDensityAt(vec2(p.x+(moonPos.x-.5)*(.72-p.y)*.75,.68+(moonPos.y-.5)*.10),t);
   float moonReflectionVisibility=moonVisible*(1.-moonCloud*.72)*moonIllumination;
   vec3 moonTint=mix(vec3(.62,.68,.82),vec3(.92,.84,.66),.58);
   waterCol+=moonTint*(moonSpec*2.2+moonGlitter*.42)*moonReflectionVisibility*.22;
   waterCol=mix(waterCol,waterCol*vec3(.66,.73,.88),1.-daylight*.78);
   float a=.22+waveHeight*.22+foam*.08;
   col=mix(waterCol,col,alpha);alpha=max(alpha,a);
 }
 // Subtle procedural land microtexture, respecting the existing SVG land silhouette.
 if(layerMode>.5 && p.y<=.255){
   vec2 g=vec2(p.x*aspect,p.y*3.4);
   float macro=fbm(g*12.);
   float grain=noise(g*vec2(360.,540.));
   float blades=fbm(g*vec2(95.,180.)+vec2(0.,t*.035));
   vec3 earth=mix(vec3(.025,.045,.065),vec3(.12,.20,.12),daylight);
   earth=mix(earth,mix(vec3(.30,.12,.075),vec3(.48,.29,.15),macro),daylight);
   earth=mix(earth,vec3(.34,.16,.12),twilight*.48);
   earth+=vec3(.08,.09,.045)*(grain-.5)+vec3(.04,.07,.025)*(blades-.5);
   float shadow=cloudDensityAt(vec2(p.x+(sunPos.x-.5)*(.78-p.y)*.62,.68+(sunPos.y-.5)*.10),t);
   float shadowStrength=shadow*sunVisible*(.34+daylight*.24);
   earth*=1.-shadowStrength;
   float nearFade=smoothstep(.255,.08,p.y);
   col=earth;alpha=nearFade*.22;
 }
 outColor=vec4(col,alpha);
}
`;

export default function WeatherShader({sunX,sunY,sunVisible,moonX,moonY,moonVisible,moonIllumination,cloud,wind,windX,windY,layer,wave,wavePeriod,rain,storm,daylight,twilight}:Props){
 const ref=useRef<HTMLCanvasElement>(null);
 const latest=useRef({sunX,sunY,sunVisible,moonX,moonY,moonVisible,moonIllumination,cloud,wind,windX,windY,layer,wave,wavePeriod,rain,storm,daylight,twilight});
 useEffect(()=>{latest.current={sunX,sunY,sunVisible,moonX,moonY,moonVisible,moonIllumination,cloud,wind,windX,windY,layer,wave,wavePeriod,rain,storm,daylight,twilight};},[sunX,sunY,sunVisible,moonX,moonY,moonVisible,moonIllumination,cloud,wind,windX,windY,layer,wave,wavePeriod,rain,storm,daylight,twilight]);
 useEffect(()=>{
  const canvas=ref.current;if(!canvas)return;
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'low-power'});
  if(!gl)return;
  const compile=(type:number,source:string)=>{const s=gl.createShader(type);if(!s)return null;gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn('Weather shader compile:',gl.getShaderInfoLog(s));gl.deleteShader(s);return null;}return s;};
  const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);if(!vs||!fs)return;
  const program=gl.createProgram();if(!program)return;gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){console.warn('Weather shader link:',gl.getProgramInfoLog(program));return;}
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.useProgram(program);const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const u=(n:string)=>gl.getUniformLocation(program,n);
  const uniforms={resolution:u('resolution'),time:u('time'),sunPos:u('sunPos'),sunVisible:u('sunVisible'),moonPos:u('moonPos'),moonVisible:u('moonVisible'),moonIllumination:u('moonIllumination'),cloudCover:u('cloudCover'),windSpeed:u('windSpeed'),windX:u('windX'),windY:u('windY'),layerMode:u('layerMode'),waveHeight:u('waveHeight'),wavePeriod:u('wavePeriod'),rain:u('rain'),storm:u('storm'),daylight:u('daylight'),twilight:u('twilight')};
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  let raf=0,start=performance.now(),width=0,height=0,visible=true;
  const resize=()=>{const r=canvas.getBoundingClientRect(),dpr=Math.min(1.25,window.devicePixelRatio||1);width=Math.max(1,Math.floor(r.width*dpr));height=Math.max(1,Math.floor(r.height*dpr));if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;gl.viewport(0,0,width,height);}};
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  const draw=(now:number)=>{if(!visible){raf=requestAnimationFrame(draw);return;}const v=latest.current;gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.useProgram(program);gl.uniform2f(uniforms.resolution,width,height);gl.uniform1f(uniforms.time,(now-start)/1000);gl.uniform2f(uniforms.sunPos,v.sunX/100,1-v.sunY/100);gl.uniform1f(uniforms.sunVisible,v.sunVisible?1:0);gl.uniform2f(uniforms.moonPos,v.moonX/100,1-v.moonY/100);gl.uniform1f(uniforms.moonVisible,v.moonVisible?1:0);gl.uniform1f(uniforms.moonIllumination,v.moonIllumination);gl.uniform1f(uniforms.cloudCover,v.cloud/100);gl.uniform1f(uniforms.windSpeed,v.wind);gl.uniform1f(uniforms.windX,v.windX);gl.uniform1f(uniforms.windY,v.windY);gl.uniform1f(uniforms.layerMode,v.layer==='clouds'?0:1);gl.uniform1f(uniforms.waveHeight,Math.min(1,v.wave/3));gl.uniform1f(uniforms.wavePeriod,v.wavePeriod);gl.uniform1f(uniforms.rain,v.rain?1:0);gl.uniform1f(uniforms.storm,v.storm?1:0);gl.uniform1f(uniforms.daylight,v.daylight);gl.uniform1f(uniforms.twilight,v.twilight);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);raf=requestAnimationFrame(draw);};
  const io=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;});io.observe(canvas);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)raf=requestAnimationFrame(draw);else{visible=true;draw(start);}
  return()=>{cancelAnimationFrame(raf);observer.disconnect();io.disconnect();gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);};
 },[]);
 return <canvas ref={ref} className={`weather-shader-canvas ${layer === "clouds" ? "weather-cloud-pass" : "weather-surface-pass"}`} aria-hidden="true"/>;
}
