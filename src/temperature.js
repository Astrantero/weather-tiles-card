// Upper bounds are inclusive in °F. Custom bands inspired by the proposed
// NWS temperature curve documented in Herbie. These are display colors.
const TEMP_BANDS=[
  [-25,"extreme_cold","#FFB8EE"],[-18,"severe_cold","#D69BFF"],
  [0,"very_cold","#998AFF"],[20,"frigid","#548FFF"],
  [32,"cold","#40C5FF"],[45,"chilly","#96F1FF"],
  [60,"cool","#45D3BA"],[72,"mild","#96DB72"],
  [82,"warm","#FFDA59"],[92,"hot","#FF983D"],
  [105,"very_hot","#FF534C"],[Infinity,"extreme_heat","#F73891"]
];
// Drop floating-point noise at an exact boundary, not fractional degrees.
const fahrenheit=(v,u)=>Number.isFinite(v)?Number(convertTemperature(v,u,"°F").toFixed(8)):null;
const bandFor=(f,bands=TEMP_BANDS)=>Number.isFinite(f)?bands.find(([upper])=>f<=upper):null;
function accentValue(high,low){
  if(high==null)return low;
  if(low==null)return high;
  return Math.abs(low-65)>Math.abs(high-65)?low:high;
}
function temperaturePaint(lo,hi,bands=TEMP_BANDS){
  const first=bandFor(lo,bands)[2];
  if(lo===hi)return first;
  const stops=[first+" 0%"];
  // Exact color changes at physical breakpoints along the low-to-high span.
  for(let i=0;i<bands.length-1;i++){
    const [limit,,color]=bands[i];
    if(limit<lo||limit>=hi)continue;
    const x=((limit-lo)*100/(hi-lo)).toFixed(3)+"%";
    stops.push(color+" "+x,bands[i+1][2]+" "+x);
  }
  return stops.length===1?first:"linear-gradient(90deg,"+stops.join(",")+")";
}
function showGraphic(c){
  const pos=c.range_position||"auto";
  return pos==="body"||pos==="divider"||pos==="auto"&&!c.studio&&["temperature","range"].includes(preset(c));
}
function temperatureGraphics(tiles,config,unit){
  const bands=studioBands(config);
  const accents=config.studio?!!config.studio.temperature:preset(config)==="temperature";
  const bars=showGraphic(config);
  const complete=[];
  for(const tile of tiles){
    const [current,high,low]=tile.temperatures.map(v=>fahrenheit(v,unit));
    delete tile.temperatures;
    if(accents)tile.accent=bandFor(tile.current?current:accentValue(high,low),bands)?.[2];
    if(bars&&low!==null&&high!==null&&high>=low)complete.push({tile,current,low,high});
  }
  if(!complete.length)return;
  const start=Math.min(...complete.map(d=>d.low))-2;
  const span=Math.max(...complete.map(d=>d.high))+2-start;
  const pos=v=>Math.round((v-start)*100/span);
  for(const {tile,current,low,high} of complete){
    tile.range={left:pos(low),width:Math.max(1,pos(high)-pos(low)),
      paint:config.design?.paint==="Smooth gradient"?
        "linear-gradient(90deg,"+bandFor(low,bands)[2]+","+bandFor(high,bands)[2]+")":
        temperaturePaint(low,high,bands),
      dot:current===null?null:pos(Math.max(low,Math.min(high,current)))};
  }
}
