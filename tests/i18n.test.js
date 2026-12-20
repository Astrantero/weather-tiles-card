import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile,cp,mkdtemp,rm,writeFile} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {spawnSync} from "node:child_process";
import {fileURLToPath,pathToFileURL} from "node:url";

const root=fileURLToPath(new URL("../",import.meta.url));
const src=await readFile(join(root,"weather-tiles-card.js"),"utf8");
const body=src+"\nexport {localizer,MESSAGES,configForm,tileElement};";
const {localizer,MESSAGES,configForm,tileElement,weatherTiles}=
  await import("data:text/javascript;base64,"+Buffer.from(body).toString("base64"));
const fixture={
  ...MESSAGES,
  fr:{"tile.now":"Actuel","field.entity":"Météo","option.icon_motion.dynamic":"Dynamique",
    "wind.WNW":"ONO","wind.gust":"R","wind.calm":"Calme","tile.low":"{value} mini"},
  "fr-CA":{"tile.today":"Auj."},
  pl:{"summary.days.few":"{count} dni","summary.days.other":"Inne {count}"}
};
const viewer=language=>localizer({locale:{language}},fixture);

test("profile locale, region, base language and English resolve per message and per viewer",()=>{
  const t=localizer({language:"de",locale:{language:"fr_ca"}},fixture);
  assert.equal(t.language,"fr-CA");
  assert.equal(t.header("today"),"AUJ.");
  assert.equal(t.header("now"),"ACTUEL");
  assert.equal(t("tile.high",{value:"10°"}),"High 10°");
  assert.equal(viewer("en").header("now"),"NOW");
  assert.equal(t("tile.low",{value:"$&"}),"$& mini");
  assert.equal(localizer({language:"fr"},fixture).header("now"),"ACTUEL");
  assert.equal(viewer("not a locale").language,"en");
  assert.equal(localizer().header("today"),"TODAY");
});

test("plural selection supports extra categories and uses English rules for English fallback",()=>{
  assert.equal(viewer("pl").count("summary.days",2),"2 dni");
  assert.equal(viewer("pl").count("summary.days",5),"Inne 5");
  assert.equal(viewer("fr").count("summary.days",0),"0 days");
  assert.equal(viewer("fr").count("summary.days",1),"1 day");
});

test("native frontend strings are optional and failures leave readable English",()=>{
  const native={localize:k=>({"ui.common.now":"Jetzt","component.weather.entity_component._.state.sunny":"Sonnig"})[k]||k};
  assert.equal(localizer(native).header("now"),"JETZT");
  assert.equal(localizer(native).condition("sunny"),"Sonnig");
  assert.equal(localizer({...native,language:"fr"},fixture).header("now"),"ACTUEL");
  for(const localize of [k=>k,()=>undefined,()=>"{missing}",()=>{throw Error()}]){
    const t=localizer({localize});
    assert.equal(t.header("today"),"TODAY");
    assert.equal(t.condition("rainy"),"Rainy");
  }
});

test("an entity formatter cannot substitute the current condition for a forecast",()=>{
  const weather={entity_id:"weather.home",state:"sunny"};
  const t=localizer({formatEntityState:()=>"Sonnig"});
  assert.equal(t.condition("sunny",weather),"Sonnig");
  assert.equal(t.condition("rainy",weather),"Rainy");
  assert.equal(t.condition("rainy",{entity_id:"sensor.station"}),"Rainy");
  assert.equal(localizer({formatEntityState:(_,state)=>state==="rainy"?"Regen":"Sonnig"}).condition("rainy",weather),"Regen");
});

test("compass, gust and calm text translate independently of wind units",()=>{
  assert.equal(viewer("fr").wind("WNW 12G21 mph"),"ONO 12R21 mph");
  assert.equal(viewer("fr").wind("@calm"),"Calme");
  assert.equal(viewer("en").wind("WNW 12G21 mph"),"WNW 12G21 mph");
});

test("all selectors have labels and language changes preserve keys, defaults and option values",()=>{
  const fields=f=>f.schema.flatMap(s=>s.schema||[s]);
  const clean=f=>fields(f).map(({name,default:d,selector})=>[name,d,selector.select?.options.map(o=>o.value)]);
  const en=configForm(),fr=configForm(viewer("fr-CA"));
  assert.deepEqual(clean(fr),clean(en));
  assert.equal(fr.computeLabel(fr.schema[0]),"Météo");
  assert.equal(en.computeLabel(en.schema[0]),"Weather entity");
  assert.ok(fields(fr).find(f=>f.name==="icon_motion").selector.select.options.some(o=>o.label==="Dynamique"));
  for(const group of en.schema)if(group.schema)assert.doesNotMatch(group.title,/^field\./);
  for(const f of fields(en)){
    assert.doesNotMatch(en.computeLabel(f),/^field\./);
    assert.doesNotMatch(en.computeHelper(f)||"",/undefined|\{\w+\}/);
    for(const o of f.selector.select?.options||[])assert.doesNotMatch(o.label,/^option\./);
  }
});

test("tile labels escape native markup and supply accessible text",()=>{
  const h={locale:{language:"de"},localize:k=>k==="ui.common.now"?"<script>":k,
    states:{"weather.home":{state:"sunny",attributes:{temperature:25,temperature_unit:"°C"}}}};
  const r=weatherTiles(h,{entity:"weather.home",forecast_days:0});
  const fake={createElement:()=>({setAttribute(k,v){this[k]=v}})};
  const el=tileElement(fake,r.tiles[0],r.temperatureUnit,undefined,r.format);
  assert.doesNotMatch(el.innerHTML,/<script>/i);
  assert.match(el.innerHTML,/&lt;SCRIPT&gt;/);
  assert.match(el["aria-label"],/25/);
});

test("build loads a partial translation, rejects mistakes and detects a stale bundle",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"weather-tiles-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  for(const f of ["scripts","src","translations","package.json"])await cp(join(root,f),join(dir,f),{recursive:true});
  const write=table=>writeFile(join(dir,"translations","fr.json"),JSON.stringify(table));
  const build=(...args)=>spawnSync(process.execPath,["scripts/build.mjs",...args],{cwd:dir,encoding:"utf8"});
  await write(fixture.fr);
  const result=build();
  assert.equal(result.status,0,result.stderr);
  const {WeatherTilesCard}=await import(pathToFileURL(join(dir,"weather-tiles-card.js")));
  const form=WeatherTilesCard.getConfigForm({language:"fr-CA"});
  assert.equal(form.computeLabel(form.schema[0]),"Météo");
  await write({"tile.now":"Maintenant"});
  assert.match(build("--check").stderr,/Run npm run build/);
  for(const entry of [{"tile.high":"Haut"},{"tile.now":"<i>ici</i>"},{"typo":"x"},{"tile.now":""}]){
    await write(entry);
    assert.match(build().stderr,/Invalid translation/);
  }
});

