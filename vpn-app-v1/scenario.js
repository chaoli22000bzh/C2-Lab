import {createAssetRegistry,installMonochromePrinterProfile} from "../r2d3-v1/asset-profiles.js?v=vpn-ip-1.0.0";
import {createRouter,configureRouterPort} from "../r2d3-v1/router-interfaces-v1.js?v=vpn-ip-1.0.0";
import {configureRemoteVpn} from "../r2d3-v1/router-vpn-remote-v1.js?v=vpn-ip-1.0.0";
import {configureSiteVpn} from "../r2d3-v1/router-vpn-site-v01.js?v=vpn-ip-1.0.0";
import {createIpReachability} from "../r2d3-v1/ip-reachability-v1.js?v=vpn-ip-1.0.0";
import {createEngine} from "../r2d3-v1/r2d3-core.js?v=vpn-ip-1.0.0";
import {createPrintServiceV1} from "../r2d3-v1/print-service-v1.js?v=vpn-ip-1.0.0";
import {createR2D3IdentityHost} from "../r2d3-v1/identity-access-host.js?v=vpn-ip-1.0.0";
import {createSmbScanClient} from "../r2d3-v1/smb-scan-client-v1.js?v=vpn-ip-1.0.0";
import {createIdentityAccessEngine} from "../identity-access-v1/src/identity-access-core.js?v=vpn-ip-1.0.0";
const assert={ok(v){if(!v)throw Error("Configuration du laboratoire refusée");}};
function remoteFixture(printer=false){
 const registry=createAssetRegistry(),router=createRouter(registry,{name:"RTR-01"}).asset;
 const profile=registry.createProfile("PC RJ45").profile;
 assert.ok(registry.addPortGroup(profile.id,{type:"ethernet-rj45",prefix:"NIC",start:1,count:1}).success);
 const nomad=registry.createAsset(profile.id,{name:"PC-NOMADE"}).asset;
 const server=registry.createAsset(printer?installMonochromePrinterProfile(registry).profile.id:profile.id,{name:printer?"IMP-LOCAL":"SRV-LOCAL"}).asset;
 const cable=(a,b)=>{
  const c=registry.createCable().cable;
  assert.ok(registry.connectCableEnd(c.id,0,a).success);
  assert.ok(registry.connectCableEnd(c.id,1,b).success);
  return c.id;
 };
 const wan=router.ports[0].id,lan=router.ports[1].id;
 const wanCable=cable(nomad.ports[0].id,wan),lanCable=cable(server.ports[0].id,lan);
 assert.ok(configureRouterPort(registry,router.id,wan,{role:"wan",mode:"static",address:"203.0.113.10",prefix:24}).success);
 assert.ok(configureRouterPort(registry,router.id,lan,{role:"lan",mode:"static",address:"192.168.10.1",prefix:24}).success);
 const addresses={
  [nomad.id]:{address:"203.0.113.20",prefix:24,gateway:"203.0.113.10"},
  [server.id]:{address:"192.168.10.10",prefix:24,gateway:"192.168.10.1"}
 };
 for(const a of [nomad,server])assert.ok(registry.setAssetInterfaceIpv4(a.id,a.ports[0].id,{mode:"static",status:"connected",...addresses[a.id],dns:[]}).success);
 const settings={wanPortId:wan,lanPortId:lan,vpnNetwork:"10.8.0.0",vpnPrefix:24,username:"eleve",password:"demo",enabled:true};
 const credentials={serverAddress:"203.0.113.10",username:"eleve",password:"demo"};
 const configure=()=>configureRemoteVpn(registry,router.id,settings);

 return {registry,router,nomad,server,wan,lan,wanCable,lanCable,addresses,settings,credentials,configure};
}


function siteFixture(printer=false,scanner=false){
 const registry=createAssetRegistry();
 const a=createRouter(registry,{name:"SITE-A"}).asset;
 const b=createRouter(registry,{name:"SITE-B"}).asset;
 const profile=registry.createProfile("PC VPN RJ45").profile;
 assert.ok(registry.addPortGroup(profile.id,{type:"ethernet-rj45",prefix:"NIC",start:1,count:1}).success);
 const pcA=registry.createAsset(profile.id,{name:scanner?"MFC-A":"PC-A"}).asset;
 const pcB=registry.createAsset(printer?installMonochromePrinterProfile(registry).profile.id:profile.id,{name:"PC-B"}).asset;
 const ports={aw:a.ports[0].id,al:a.ports[1].id,bw:b.ports[0].id,bl:b.ports[1].id};
 const cable=(x,y)=>{
  const c=registry.createCable().cable;
  assert.ok(registry.connectCableEnd(c.id,0,x).success);
  assert.ok(registry.connectCableEnd(c.id,1,y).success);
  return c.id;
 };
 const cableA=cable(pcA.ports[0].id,ports.al);
 const cableWAN=cable(ports.aw,ports.bw);
 const cableB=cable(pcB.ports[0].id,ports.bl);
 for(const [r,id,role,address] of [
  [a,ports.aw,"wan","203.0.113.1"],[a,ports.al,"lan","192.168.10.1"],
  [b,ports.bw,"wan","203.0.113.2"],[b,ports.bl,"lan","192.168.20.1"]
 ])assert.ok(configureRouterPort(registry,r.id,id,{role,mode:"static",address,prefix:24}).success);
 const ca={wanPortId:ports.aw,lanPortId:ports.al,peerAddress:"203.0.113.2",remoteNetwork:"192.168.20.0",remotePrefix:24,sharedKey:"demo-site-a-b",enabled:true};
 const cb={wanPortId:ports.bw,lanPortId:ports.bl,peerAddress:"203.0.113.1",remoteNetwork:"192.168.10.0",remotePrefix:24,sharedKey:"demo-site-a-b",enabled:true};
 const configure=()=>{assert.ok(configureSiteVpn(registry,a.id,ca).success);assert.ok(configureSiteVpn(registry,b.id,cb).success)};
 const addresses={[pcA.id]:{address:"192.168.10.10",prefix:24,gateway:"192.168.10.1"},
  [pcB.id]:{address:"192.168.20.10",prefix:24,gateway:"192.168.20.1"}};
 for(const a of [pcA,pcB])assert.ok(registry.setAssetInterfaceIpv4(a.id,a.ports[0].id,{mode:"static",status:"connected",...addresses[a.id],dns:a.id===pcA.id?["192.168.20.10"]:[]}).success);

 return {registry,a,b,pcA,pcB,ports,cableA,cableB,cableWAN,ca,cb,configure,addresses};
}


export function createLab(mode,service){
 const printer=service==="print",nomad=mode==="remote";
 const f=nomad?remoteFixture(printer):siteFixture(printer,service==="scanner");
 f.configure();
 const source=nomad?f.nomad:f.pcA,target=nomad?f.server:f.pcB;
 const h=createIpReachability({registry:f.registry});
 const wanPort=nomad?f.wan:f.ports.bw;
 const mapping={[source.id]:"client",[target.id]:"server"};
 const objects=[source,target].map((a,i)=>({id:i?"server":"client",assetId:a.id,name:a.name,kind:"ethernet-endpoint",ports:[{id:"eth0",type:"rj45"}],config:{ipv4:{interfaceId:"eth0",mode:"static",address:f.addresses[a.id].address,prefix:24},...(i&&!printer?{applicationServices:{smb:true,"ad-ds":true}}:{})},runtime:{}}));
 const network=createEngine({format:"r2d3-scenario",schemaVersion:1,scenarioId:"vpn-app-lab",scenarioVersion:"1.0.0",capabilities:{network:true},objects,links:[]},h.coreOptions(mapping));
 const spool=printer?createPrintServiceV1({registry:f.registry,printerAssetId:target.id,observeIpReachability:h.observe}):null;
 let identity=null;
 if(!printer){
  // Local server account avoids inventing a domain controller on a separate link.
  const account=(id,ownerId,login)=>({id,kind:"local",ownerId,login,displayName:login,enabled:true,locked:false,credentialRevision:0,ouId:null});
  const scenario={format:"identity-access-scenario",schemaVersion:1,state:{format:"identity-access-state",schemaVersion:1,revision:0,nextIds:{account:2,group:0,folder:1,file:1,share:1,session:1,profile:1,driveRule:0,ou:0},domain:null,machineMemberships:[],organizationalUnits:[],accounts:[...(service==="scanner"?[]:[account("account-1",source.id,"Julie")]),account("account-2",target.id,"Julie")],groups:[],groupMemberships:[],administratorAssignments:[],folders:[{id:"folder-1",machineId:target.id,parentId:null,name:"Comptabilite",inheritanceEnabled:true,acl:[{principalId:"account-2",level:"write",inheritable:true}]}],files:[{id:"file-1",folderId:"folder-1",name:"Budget.txt",content:"Budget fictif"}],shares:[{id:"share-1",machineId:target.id,folderId:"folder-1",name:"Comptabilite",acl:[{principalId:"account-2",level:"write",inheritable:false}]}],sessions:service==="scanner"?[]:[{id:"session-1",machineId:source.id,accountId:"account-1",kind:"local",active:true,profileId:"profile-1",mappedDrives:[]}],profiles:service==="scanner"?[]:[{id:"profile-1",machineId:source.id,accountId:"account-1"}],driveMappingRules:[]}};
  identity=createIdentityAccessEngine({scenario,host:createR2D3IdentityHost({assetRegistry:f.registry,networkEngine:network,assetToNetworkId:mapping,assetKinds:{[source.id]:service==="scanner"?"mfc":"computer",[target.id]:"server"}})});
 }
 const unc="\\\\"+f.addresses[target.id].address+"\\Comptabilite";
 const scanner=identity?createSmbScanClient({engine:identity,sourceMachineId:source.id,resolveServer:n=>n===f.addresses[target.id].address?target.id:null,resolveCredential:({machineId,login,password})=>machineId===target.id&&login==="Julie"&&password==="demo"?{accountId:"account-2",credentialRevision:0}:null}):null;
 const smbAccess=()=>identity?.query({type:"access.evaluateSmb",sessionId:"session-1",shareId:"share-1",credentialAccountId:"account-2",operation:"read"});
 function openShare(path){
  if(String(path).trim().toLowerCase()!==unc.toLowerCase())return {success:false,code:"share_not_found"};
  const access=service==="scanner"?identity.query({type:"smb.clientEvaluateAccess",sourceMachineId:source.id,shareId:"share-1",credentialAccountId:"account-2",credentialRevision:0,operation:"read"}):smbAccess();if(!access?.success)return access;
  const files=identity.getSnapshot().files.filter(x=>x.folderId==="folder-1").map(({id,name})=>({id,name}));
  return {...access,files};
 }
 function readFile(path,id){const r=openShare(path);if(!r?.success)return r;
  if(!r.files.some(x=>x.id===id))return {success:false,code:"file_not_found"};
  const file=identity.getSnapshot().files.find(x=>x.id===id);return {success:true,code:"file_opened",file};}
 return {mode,service,source,target,scanner,addresses:f.addresses,credentials:f.credentials,unc,openShare,readFile,
 vpnOptions:nomad?{registry:f.registry,routerId:f.router.id,clientId:source.id,ipHost:h}:null,
 connect:(credentials=f.credentials)=>nomad?h.connect({routerId:f.router.id,clientId:source.id,credentials}):{success:true},
 disconnect:()=>h.disconnect(source.id),session:()=>h.getSession(source.id),
 cut:()=>f.registry.disconnectCableEnd(nomad?f.wanCable:f.cableWAN,1),
 repair:()=>f.registry.connectCableEnd(nomad?f.wanCable:f.cableWAN,1,wanPort),
 ping:()=>h.observe({sourceId:source.id,targetId:target.id}),
 smb:smbAccess,
 submit:()=>spool?.submit({sourceAssetId:source.id,document:"Budget.txt",pages:1}),advance:()=>spool?.advance(),jobs:()=>spool?.getJobs()??[]};
}
