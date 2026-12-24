/* One civil calendar for every view, independent of browser timezone/DST. */
(function(root){
 const options=[
 ['auto','Automático','Según la fecha de Bilbao'],['default','Contemporáneo','La casa original'],
 ['spring','Primavera','Flores, pájaros y sol'],['summer','Verano','Sol y jardín verde'],
 ['autumn','Otoño','Hojas doradas y ocres'],['winter','Invierno','Nieve en jardín y tejado'],
 ['christmas','Navidad','Nieve, luces y árbol'],['olentzero','Olentzero','24 de diciembre · carbón y nieve'],
 ['reyes','Reyes Magos','5 y 6 de enero · los tres Reyes'],['newyear','Año Nuevo','31 de diciembre y 1 de enero'],
 ['carnival','Carnavales','De jueves a martes de Carnaval'],['easter','Semana Santa','Domingo de Ramos a Pascua'],
 ['valentine','San Valentín','14 de febrero'],['sanjuan','San Juan','23 y 24 de junio'],
 ['hispanidad','Día de la Hispanidad','12 de octubre'],['halloween','Halloween','25 a 31 de octubre'],
 ['basque','Euskal Jaia','Selección manual · ikurriñas'],['middle-earth','Tierra Media','Selección manual · bosque fantástico']
 ];
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Madrid',year:'numeric',month:'2-digit',day:'2-digit'});
 function civil(date){let out={};for(const part of formatter.formatToParts(date))if(part.type!=='literal')out[part.type]=Number(part.value);return out}
 function easter(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,n=Math.floor((a+11*h+22*l)/451),v=h+l-7*n+114;return Date.UTC(y,Math.floor(v/31)-1,v%31+1)}
 function calendar(date=new Date()){
  const {year:y,month:m,day:d}=civil(date);
  if(m===12&&d===24)return 'olentzero';
  if(m===12&&d===31||m===1&&d===1)return 'newyear';
  if(m===1&&d>=5&&d<=6)return 'reyes';
  if(m===12)return 'christmas';
  if(m===2&&d===14)return 'valentine';
  if(m===10&&d===12)return 'hispanidad';
  if(m===10&&d>=25)return 'halloween';
  if(m===6&&d>=23&&d<=24)return 'sanjuan';
  const delta=(easter(y)-Date.UTC(y,m-1,d))/86400000;
  if(delta>=47&&delta<=52)return 'carnival';
  if(delta>=0&&delta<=7)return 'easter';
  return m>=3&&m<=5?'spring':m>=6&&m<=8?'summer':m>=9&&m<=11?'autumn':'winter';
 }
 const valid=id=>options.some(t=>t[0]===id);
 const effective=(id,date)=>id==='auto'||!valid(id)?calendar(date):id;
 root.IgorCalendar={options,calendar,effective,valid};
 if(typeof module!=='undefined')module.exports=root.IgorCalendar;
})(typeof window==='undefined'?globalThis:window);
