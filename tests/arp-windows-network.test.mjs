import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createEngine,restoreEngine} from "../r2d3-v1/r2d3-core.js";
import {formatArpTable,formatArpClear} from "../shared-ui/v1/arp.js";
import {formatIpconfig} from "../shared-ui/v1/ipconfig.js";

test("Console ARP du laboratoire : MAC du scénario, affichage IPv4 et purge du poste sélectionné",()=>{
 const scenario=JSON.parse(readFileSync(new URL("../r2d3-v1/arp-windows-scenario.json",import.meta.url),"utf8"));
 let engine=createEngine(scenario);
 const printer=engine.getSnapshot().objectsById["printer-dhcp"],peerId=printer.id;
 const first="pc-dhcp-01",second="pc-dhcp-02";
 const cmd=(id,type,targetId,params)=>engine.dispatch({commandVersion:1,id,type,targetId,params});
 for(const pc of [first,second]){
  assert.equal(engine.query({type:"network.ping",sourceId:pc,targetId:peerId}).success,true);
  assert.equal(cmd("learn-"+pc,"network.arpLearn",pc,{peerId}).status,"applied");
 }
 const saved=engine.exportState();engine=restoreEngine(scenario,saved);assert.deepEqual(engine.exportState(),saved);
 const cache=pc=>engine.query({type:"network.arpTable",sourceId:pc}).entries;
 const config=engine.getSnapshot().objectsById[first].config;
 const entries=cache(first),output=formatArpTable({interfaceAddress:config.ipv4.address,entries});
 assert.deepEqual(entries,[{address:printer.config.ipv4.address,mac:printer.config.macAddress.toLowerCase(),type:"dynamique"}]);
 assert.ok(output.includes(config.ipv4.address));assert.ok(output.includes(entries[0].mac));
 assert.ok(formatIpconfig({ipv4:config.ipv4,gateway:config.networkOptions?.gateway}).includes(config.ipv4.address));
 assert.equal(cmd("clear","network.arpClear",first,{}).status,"applied");
 assert.ok(formatArpClear().includes("arp -d *"));assert.deepEqual(cache(first),[]);assert.deepEqual(cache(second),entries);
});
