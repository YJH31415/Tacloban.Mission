import {useEffect} from 'react';
type SolarLocation={lat:number;lon:number;name:string};
const DEFAULT_LOCATION:SolarLocation={lat:11.244,lon:125.003,name:'Tacloban, Philippines'};
const getLocation=():SolarLocation=>{try{const value=JSON.parse(localStorage.getItem('tm-solar-location')||'null');if(value&&Number.isFinite(value.lat)&&Number.isFinite(value.lon)&&value.lat>=-90&&value.lat<=90&&value.lon>=-180&&value.lon<=180)return value}catch{}return DEFAULT_LOCATION};

// NOAA-style solar position approximation. Azimuth is clockwise from true north.
function solarPosition(date:Date,lat:number,lon:number){
  const rad=Math.PI/180,deg=180/Math.PI;
  const jd=date.getTime()/86400000+2440587.5;
  const t=(jd-2451545)/36525;
  const L0=((280.46646+t*(36000.76983+t*0.0003032))%360+360)%360;
  const M=357.52911+t*(35999.05029-0.0001537*t);
  const e=0.016708634-t*(0.000042037+0.0000001267*t);
  const c=Math.sin(M*rad)*(1.914602-t*(0.004817+0.000014*t))+Math.sin(2*M*rad)*(0.019993-0.000101*t)+Math.sin(3*M*rad)*0.000289;
  const omega=125.04-1934.136*t;
  const lambda=L0+c-0.00569-0.00478*Math.sin(omega*rad);
  const eps=23+(26+(21.448-t*(46.815+t*(0.00059-t*0.001813)))/60)/60+0.00256*Math.cos(omega*rad);
  const decl=Math.asin(Math.sin(eps*rad)*Math.sin(lambda*rad));
  const y=Math.tan(eps*rad/2)**2;
  const eq=4*deg*(y*Math.sin(2*L0*rad)-2*e*Math.sin(M*rad)+4*e*y*Math.sin(M*rad)*Math.cos(2*L0*rad)-0.5*y*y*Math.sin(4*L0*rad)-1.25*e*e*Math.sin(2*M*rad));
  const utcMinutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
  const trueSolar=((utcMinutes+eq+4*lon)%1440+1440)%1440;
  const hourAngle=(trueSolar/4-180)*rad;
  const latitude=lat*rad;
  const sinAlt=Math.sin(latitude)*Math.sin(decl)+Math.cos(latitude)*Math.cos(decl)*Math.cos(hourAngle);
  const altitude=Math.asin(Math.max(-1,Math.min(1,sinAlt)))*deg;
  const azimuth=(Math.atan2(Math.sin(hourAngle),Math.cos(hourAngle)*Math.sin(latitude)-Math.tan(decl)*Math.cos(latitude))*deg+180+360)%360;
  return {altitude,azimuth};
}
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export function useSolarGlass(){
  useEffect(()=>{
    let timer=0,alive=true;
    const root=document.documentElement;
    const render=()=>{
      if(!alive)return;
      const location=getLocation();
      const {altitude,azimuth}=solarPosition(new Date(),location.lat,location.lon);

      // Keep twilight visible, then transition from warm sunrise/sunset to a
      // brighter, less saturated midday reflection using perceptual OKLCH.
      const daylight=smooth(-8,1,altitude);
      const sunStrength=daylight*(0.34+0.66*smooth(-1,38,altitude));
      const warm=1-smooth(2,42,altitude);
      const lightness=0.84+0.10*smooth(0,42,altitude);
      const chroma=0.045+0.105*warm;
      const hue=92-43*warm;
      const color=`oklch(${lightness.toFixed(3)} ${chroma.toFixed(3)} ${hue.toFixed(1)} / ${(0.88*sunStrength).toFixed(3)})`;
      const edgeColor=`oklch(${Math.min(0.98,lightness+0.045).toFixed(3)} ${(chroma*0.82).toFixed(3)} ${hue.toFixed(1)} / ${(0.94*sunStrength).toFixed(3)})`;

      const x=50+Math.sin(azimuth*Math.PI/180)*38;
      const y=48-Math.sin(altitude*Math.PI/180)*27;
      const angle=Math.atan2(Math.cos(azimuth*Math.PI/180),-Math.sin(altitude*Math.PI/180)+0.18)*180/Math.PI;
      root.style.setProperty('--sun-x',x.toFixed(2)+'%');
      root.style.setProperty('--sun-y',y.toFixed(2)+'%');
      root.style.setProperty('--sun-angle',angle.toFixed(2)+'deg');
      root.style.setProperty('--sun-alpha',sunStrength.toFixed(4));
      root.style.setProperty('--sun-color',color);
      root.style.setProperty('--sun-edge',edgeColor);
      root.style.setProperty('--sun-strength',sunStrength.toFixed(4));
      root.style.setProperty('--sun-altitude',altitude.toFixed(2)+'deg');
      timer=window.setTimeout(render,60000) as unknown as number;
    };
    render();
    const onLocationChange=()=>{window.clearTimeout(timer);render()};
    window.addEventListener('tm-solar-location-change',onLocationChange);
    return()=>{alive=false;window.clearTimeout(timer);window.removeEventListener('tm-solar-location-change',onLocationChange)};
  },[]);
}
