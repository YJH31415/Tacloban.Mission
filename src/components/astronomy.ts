const RAD=Math.PI/180,DEG=180/Math.PI;
const norm=(v:number)=>((v%360)+360)%360;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const dot=(a:{x:number;y:number;z:number},b:{x:number;y:number;z:number})=>a.x*b.x+a.y*b.y+a.z*b.z;
const unit=(ra:number,dec:number)=>({x:Math.cos(dec)*Math.cos(ra),y:Math.cos(dec)*Math.sin(ra),z:Math.sin(dec)});
function julianDate(date:Date){return date.getTime()/86400000+2440587.5}
function sunCoordinates(jd:number){
 const d=jd-2451543.5,T=(jd-2451545)/36525;
 const w=(282.9404+4.70935e-5*d)*RAD,e=.016709-1.151e-9*d,M=norm(356.0470+.9856002585*d)*RAD;
 const E=M+e*Math.sin(M)*(1+e*Math.cos(M));
 const xv=Math.cos(E)-e,yv=Math.sqrt(1-e*e)*Math.sin(E);
 const v=Math.atan2(yv,xv),r=Math.sqrt(xv*xv+yv*yv),lon=v+w;
 const eps=(23.4393-3.563e-7*d)*RAD;
 const x=r*Math.cos(lon),y=r*Math.sin(lon);
 const ra=Math.atan2(y*Math.cos(eps),x),dec=Math.asin(Math.sin(lon)*Math.sin(eps));
 return {ra,dec,lon:norm(lon*DEG),meanAnomaly:M,obliquity:eps,distanceAu:r};
}
function moonCoordinates(jd:number){
 const d=jd-2451543.5;
 const N=norm(125.1228-.0529538083*d)*RAD,i=5.1454*RAD,w=norm(318.0634+.1643573223*d)*RAD;
 const a=60.2666,e=.0549,M=norm(115.3654+13.0649929509*d)*RAD;
 const E=M+e*Math.sin(M)*(1+e*Math.cos(M));
 const xv=a*(Math.cos(E)-e),yv=a*Math.sqrt(1-e*e)*Math.sin(E);
 const v=Math.atan2(yv,xv),r=Math.sqrt(xv*xv+yv*yv),vw=v+w;
 const xh=r*(Math.cos(N)*Math.cos(vw)-Math.sin(N)*Math.sin(vw)*Math.cos(i));
 const yh=r*(Math.sin(N)*Math.cos(vw)+Math.cos(N)*Math.sin(vw)*Math.cos(i));
 const zh=r*Math.sin(vw)*Math.sin(i);
 let lon=Math.atan2(yh,xh),lat=Math.atan2(zh,Math.sqrt(xh*xh+yh*yh));
 const sun=sunCoordinates(jd),sunM=sun.meanAnomaly,moonM=M;
 const meanLon=norm((N+w+M)*DEG),D=norm(meanLon-sun.lon)*RAD,F=norm(meanLon-N*DEG)*RAD;
 const corr=(-1.274*Math.sin(moonM-2*D)+.658*Math.sin(2*D)-.186*Math.sin(sunM)-.059*Math.sin(2*moonM-2*D)-.057*Math.sin(moonM-2*D+sunM)+.053*Math.sin(moonM+2*D)+.046*Math.sin(2*D-sunM)+.041*Math.sin(moonM-sunM)-.035*Math.sin(D)-.031*Math.sin(moonM+sunM)-.015*Math.sin(2*F-2*D)+.011*Math.sin(moonM-4*D))*RAD;
 const latCorr=(-.173*Math.sin(F-2*D)-.055*Math.sin(moonM-F-2*D)-.046*Math.sin(moonM+F-2*D)+.033*Math.sin(F+2*D)+.017*Math.sin(2*moonM+F))*RAD;
 lon+=corr;lat+=latCorr;
 const distanceKm=r*6378.14-.58*Math.cos(moonM-2*D)-.46*Math.cos(2*D);
 const eps=sun.obliquity,x=Math.cos(lat)*Math.cos(lon),y=Math.cos(lat)*Math.sin(lon),z=Math.sin(lat);
 const xe=x,ye=y*Math.cos(eps)-z*Math.sin(eps),ze=y*Math.sin(eps)+z*Math.cos(eps);
 return {ra:Math.atan2(ye,xe),dec:Math.atan2(ze,Math.sqrt(xe*xe+ye*ye)),lon:norm(lon*DEG),lat:lat*DEG,distanceKm};
}
function horizontal(ra:number,dec:number,lat:number,lon:number,jd:number,parallaxDeg=0){
 const T=(jd-2451545)/36525;
 const gmst=norm(280.46061837+360.98564736629*(jd-2451545)+.000387933*T*T-T*T*T/38710000);
 const H=((gmst+lon)*RAD-ra+Math.PI*3)%(Math.PI*2)-Math.PI,phi=lat*RAD;
 let alt=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(H));
 const az=Math.atan2(Math.sin(H),Math.cos(H)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))+Math.PI;
 // First-order topocentric correction; adequate for a sky-scene projection.
 alt-=parallaxDeg*RAD*Math.cos(alt);
 return {alt:alt*DEG,az:norm(az*DEG)};
}
function separation(alt1:number,az1:number,alt2:number,az2:number){
 const a=alt1*RAD,b=alt2*RAD,da=(az1-az2)*RAD;
 return Math.acos(clamp(Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(da),-1,1))*DEG;
}
export type EclipseKind='none'|'penumbral'|'partial'|'total'|'annular';
export type MoonState={alt:number;az:number;illumination:number;phaseAngle:number;waxing:boolean;angularDiameter:number;phaseName:string;solarEclipse:EclipseKind;solarEclipseMagnitude:number;lunarEclipse:EclipseKind;lunarEclipseMagnitude:number;lunarShadowOffset:number};
export function calculateMoon(loc:{lat:number;lon:number},date=new Date()):MoonState{
 const jd=julianDate(date),sun=sunCoordinates(jd),moon=moonCoordinates(jd);
 const moonParallax=Math.asin(6378.14/moon.distanceKm)*DEG;
 const sunH=horizontal(sun.ra,sun.dec,loc.lat,loc.lon,jd);
 const moonH=horizontal(moon.ra,moon.dec,loc.lat,loc.lon,jd,moonParallax);
 const elong=Math.acos(clamp(dot(unit(sun.ra,sun.dec),unit(moon.ra,moon.dec)),-1,1));
 const illumination=(1-Math.cos(elong))/2;
 const elongLon=norm(moon.lon-sun.lon),waxing=elongLon<180;
 const phaseName=illumination<.015?'삭':illumination<.48?(waxing?'초승달':'그믐달'):illumination<.52?(waxing?'상현달':'하현달'):illumination<.985?(waxing?'차오르는 달':'기우는 달'):'보름달';
 const moonRadius=Math.asin(1737.4/moon.distanceKm)*DEG,sunRadius=.2666;
 const sep=separation(moonH.alt,moonH.az,sunH.alt,sunH.az);
 let solarEclipse:EclipseKind='none',solarEclipseMagnitude=0;
 if(sep<moonRadius+sunRadius){
   solarEclipseMagnitude=clamp((moonRadius+sunRadius-sep)/(2*sunRadius),0,1);
   if(sep<=Math.abs(moonRadius-sunRadius))solarEclipse=moonRadius>=sunRadius?'total':'annular';else solarEclipse='partial';
 }
 const antiSun=unit(sun.ra+Math.PI,-sun.dec),moonGeo=unit(moon.ra,moon.dec);
 const lunarOffset=Math.acos(clamp(dot(antiSun,moonGeo),-1,1))*DEG;
 const umbraRadius=Math.asin((6378.14-(moon.distanceKm*(695700-6378.14)/149597870.7))/moon.distanceKm)*DEG;
 const penumbraRadius=Math.asin((6378.14+(moon.distanceKm*(695700+6378.14)/149597870.7))/moon.distanceKm)*DEG;
 let lunarEclipse:EclipseKind='none',lunarEclipseMagnitude=0;
 if(lunarOffset<penumbraRadius+moonRadius){lunarEclipse='penumbral';lunarEclipseMagnitude=clamp((penumbraRadius+moonRadius-lunarOffset)/(2*moonRadius),0,1)}
 if(lunarOffset<umbraRadius+moonRadius){lunarEclipse='partial';lunarEclipseMagnitude=clamp((umbraRadius+moonRadius-lunarOffset)/(2*moonRadius),0,1)}
 if(lunarOffset<umbraRadius-moonRadius){lunarEclipse='total';lunarEclipseMagnitude=1}
 return {alt:moonH.alt,az:moonH.az,illumination,phaseAngle:elong*DEG,waxing,angularDiameter:moonRadius*2,phaseName,solarEclipse,solarEclipseMagnitude,lunarEclipse,lunarEclipseMagnitude,lunarShadowOffset:clamp(.5+lunarOffset/Math.max(.01,umbraRadius+moonRadius)*.5,0,1)};
}
