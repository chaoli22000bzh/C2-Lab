import test from "node:test";
import assert from "node:assert/strict";
import {readdirSync,readFileSync} from "node:fs";
import {allocateInterfaceMac,normalizeInterfaceMac} from "../r2d3-v1/mac-address-v1.js";
const dir=new URL("../r2d3-v1/",import.meta.url);
for(const file of readdirSync(dir).filter(x=>x==="scenario.json"||x.endsWith("-scenario.json"))){
 test("MAC scénario : "+file,()=>{
  const s=JSON.parse(readFileSync(new URL(file,dir),"utf8"));
  const occupied=new Set();
  for(const o of s.objects??[]){
   if(!o.config?.ipv4)continue;
   const mac=o.config.macAddress;
   assert.equal(normalizeInterfaceMac(mac),mac);
   assert.equal(mac,allocateInterfaceMac({manufacturer:o.manufacturer,assetId:o.id,interfaceId:o.config.ipv4.interfaceId??o.ports[0].id,occupied}));
   assert.ok(!occupied.has(mac));
   occupied.add(mac);
  }
 });
}
