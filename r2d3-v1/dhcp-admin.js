import {formatIpconfigRelease,formatIpconfigRenew} from "../shared-ui/v1/dhcp-commands.js";
import {formatIpconfigAll} from "../shared-ui/v1/ipconfig-all.js";
import {formatIpconfig} from "../shared-ui/v1/ipconfig.js";
import {createPingAnimator} from "../shared-ui/v1/ping-animation.js";
import {createWindowsFieldFormatter} from "../shared-ui/v1/windows-fields.js";
import {createEngine} from "./r2d3-core.js";
const $=id=>document.getElementById(id);
const clients=["pc-dhcp-01","pc-dhcp-02"];
const labels={"pc-dhcp-01":"PC 1","pc-dhcp-02":"PC 2"};
const cables={"pc-dhcp-01":"cable-dhcp-pc","pc-dhcp-02":"cable-dhcp-pc-02"};
let engine,scenario,sequence=0;
const snapshot=()=>engine.getSnapshot();
const command=(type,targetId,params={})=>engine.dispatch({id:"multi-"+(++sequence),commandVersion:1,type,targetId,params,expectedRevision:snapshot().revision});
const demoClock=Date.UTC(2026,10,6,9,15,0);
const leaseDate=seconds=>new Intl.DateTimeFormat("fr-FR",{timeZone:"UTC",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(new Date(demoClock+seconds*1000));
const mask=prefix=>{
 if(prefix===null)return "";
 const m=prefix===0?0:(0xffffffff<<(32-prefix))>>>0;
 return [24,16,8,0].map(x=>(m>>>x)&255).join(".");
};
const width="Adresse d'autoconfiguration IPv4".length;
const field=createWindowsFieldFormatter(["Nom de l'hôte","Description","Adresse physique","DHCP activé","Configuration automatique activée","Adresse d'autoconfiguration IPv4","Masque de sous-réseau","Passerelle par défaut","NetBIOS sur Tcpip","Adresse IPv4","Config. automatique","Bail obtenu","Bail expirant","Serveur DHCP","Serveurs DNS"]);
const selected=()=>$("console-pc").value;
const pc=id=>snapshot().objectsById[id];
function showIpconfig(full){
 const id=selected(),c=pc(id),v=c.config.ipv4,o=c.config.networkOptions??{gateway:null,dns:[]};
 if(!full){
  $("console").textContent=formatIpconfig({ipv4:v,gateway:o.gateway,connected:snapshot().linksById[cables[id]].connected});
  return;
 }
 const lease=v.lease;
 $("console").textContent=formatIpconfigAll({ipv4:v,hostname:c.name,dhcp:true,gateway:o.gateway,dns:o.dns,description:"Intel(R) Ethernet Controller (3) I225-V",mac:c.config.macAddress,dhcpServer:lease?snapshot().objectsById[lease.serverId]?.config.ipv4.address:undefined,leaseStart:lease?leaseDate(lease.start):undefined,leaseEnd:lease?leaseDate(lease.expires):undefined,netbios:v.address?.startsWith("169.254.")?"Activé":undefined});
}
function poolSummary(){
 const pool=snapshot().objectsById["srv-dhcp"].config.dhcpPool;
 $("pool-summary").textContent="Plage "+pool.start+" à "+pool.end+" · Durée des nouveaux baux : "+(pool.leaseSeconds/3600)+" h · Exclusions : "+(pool.exclusions.length?pool.exclusions.join(", "):"aucune")+" · Réservation PC 2 : "+(pool.reservations.length?pool.reservations[0].address:"aucune");
}
function fillPoolInputs(){
 const pool=snapshot().objectsById["srv-dhcp"].config.dhcpPool;
 $("pool-start").value=pool.start;
 $("pool-end").value=pool.end;
 $("lease-hours").value=String(pool.leaseSeconds/3600);
 $("exclusions").value=pool.exclusions.join(", ");
 $("reservation").value=pool.reservations.find(r=>r.mac.toUpperCase()===snapshot().objectsById["pc-dhcp-02"].config.macAddress.toUpperCase())?.address??"";
}
function update(){
 const st=snapshot(),sv=st.objectsById["srv-dhcp"];
 $("mac-pc2").textContent=st.objectsById["pc-dhcp-02"].config.macAddress;
 const clock=st.simulationClock;
 $("time-value").textContent=Math.floor(clock/3600)+" h "+String(Math.floor(clock%3600/60)).padStart(2,"0");
 const time=seconds=>Math.floor(seconds/3600)+" h "+String(Math.floor(seconds%3600/60)).padStart(2,"0");
 const timing=id=>{
  const lease=st.objectsById[id].config.ipv4.lease;
  const runtime=st.runtime[id];
  if(!lease)return labels[id]+" : "+(runtime?.dhcpStatus==="expired"?"bail expiré":runtime?.dhcpStatus==="apipa"?"APIPA":"aucun bail actif");
  const duration=lease.expires-lease.start;
  const phase=runtime?.dhcpLeasePhase;
  const note=phase?(" · Dernier événement : "+({"renewed-t1":"T1 renouvelé","renewed-t2":"T2 renouvelé","t1-failed":"échec T1","t2-failed":"échec T2"}[phase]??phase)):"";
  return labels[id]+" : T1 à "+time(lease.start+Math.floor(duration/2))+
   ", T2 à "+time(lease.start+Math.floor(duration*0.875))+
   ", expiration à "+time(lease.expires)+note;
 };
 $("lease-summary").textContent=clients.map(timing).join(" | ");
 $("server-status").textContent=sv.config.dhcpEnabled?"Service actif":"Service arrêté";
 $("server-status").className="status "+(sv.config.dhcpEnabled?"good":"bad");
 poolSummary();
 $("toggle-server").textContent=sv.config.dhcpEnabled?"Arrêter le service DHCP":"Démarrer le service DHCP";
 for(const id of clients){
  const v=st.objectsById[id].config.ipv4;
  const status=st.runtime[id]?.dhcpStatus??"waiting";
  const modes={waiting:"En attente de bail",released:"Adresse DHCP libérée",lease:"Bail DHCP attribué",apipa:"Adresse APIPA obtenue","lease-retained":"Bail valide conservé",expired:"Bail expiré"};
  const linked=st.linksById[cables[id]].connected;
  $("ip-"+id).textContent=v.address??"Aucune adresse IPv4";
  $("status-"+id).textContent=modes[status]??status;
  $("status-"+id).className="status "+(["lease","lease-retained"].includes(status)?"good":status==="apipa"?"bad":"");
  $("cable-"+id).textContent=linked?"Branché":"Débranché";
  $("wire-"+id).textContent=linked?"Débrancher le "+labels[id]:"Rebrancher le "+labels[id];
 }
 if($("console").textContent.includes("Configuration IP de Windows"))showIpconfig($("console").textContent.includes(">ipconfig /all"));
}
function apply(type,targetId,params={}){
 const result=command(type,targetId,params);
 if(result.status!=="applied")$("feedback").textContent="Commande refusée : "+(result.message??result.code);
 update();
 return result;
}
function renewalMessage(id){
 const outcome=snapshot().runtime[id]?.dhcpStatus;
 const parts={lease:"bail DHCP attribué",apipa:"aucune réponse DHCP, adresse APIPA obtenue","lease-retained":"renouvellement impossible, bail valide conservé"};
 return labels[id]+" · ipconfig /renew : "+(parts[outcome]??"état indisponible")+".";
}
const pingAnimator=createPingAnimator($("ping-console"));
async function start(){
 try{
  const res=await fetch("./dhcp-admin-scenario.json",{cache:"no-store"});
  if(!res.ok)throw Error("Scénario indisponible");
  scenario=await res.json();engine=createEngine(scenario);
  for(const id of clients){
   $("release-"+id).addEventListener("click",()=>{
    const result=apply("dhcp.release",id);
    if(result.status==="applied")$("feedback").textContent=labels[id]+" · ipconfig /release : adresse et bail DHCP abandonnés.";
    $("console-pc").value=id;
    if(result.status==="applied")$("console").textContent=formatIpconfigRelease({ipv4:pc(id).config.ipv4});
   });
   $("renew-"+id).addEventListener("click",()=>{
    const result=apply("dhcp.request",id);
    if(result.status==="applied")$("feedback").textContent=renewalMessage(id);
    $("console-pc").value=id;
    if(result.status==="applied")$("console").textContent=formatIpconfigRenew({ipv4:pc(id).config.ipv4,status:snapshot().runtime[id].dhcpStatus,gateway:pc(id).config.networkOptions?.gateway});
   });
   $("wire-"+id).addEventListener("click",()=>{
    const connected=snapshot().linksById[cables[id]].connected;
    if(apply("network.setLinkConnected",cables[id],{connected:!connected}).status==="applied")
     $("feedback").textContent=labels[id]+" : câble "+(connected?"débranché.":"rebranché.");
   });
  }
  $("pool-form").addEventListener("submit",event=>{
   event.preventDefault();
   const start=$("pool-start").value.trim();
   const end=$("pool-end").value.trim();
   const exclusions=$("exclusions").value.split(",").map(x=>x.trim()).filter(Boolean);
   const reserved=$("reservation").value.trim();
   const leaseHours=Number($("lease-hours").value);
   const reservations=reserved?[{mac:snapshot().objectsById["pc-dhcp-02"].config.macAddress,address:reserved}]:[];
   if(!Number.isInteger(leaseHours)||leaseHours<1||leaseHours>720){
    $("pool-feedback").textContent="Durée invalide : saisir un nombre entier entre 1 et 720 heures.";
    return;
   }
   const result=apply("dhcp.configurePool","srv-dhcp",{start,end,exclusions,reservations,leaseSeconds:leaseHours*3600});
   if(result.status==="applied"){
    $("pool-feedback").textContent="Configuration enregistrée. La nouvelle durée s'appliquera aux prochains baux ou renouvellements. Les échéances existantes restent inchangées.";
    $("feedback").textContent="Paramètres du serveur DHCP enregistrés.";
   }else{
    $("pool-feedback").textContent="Configuration refusée : vérifier la plage, la durée du bail, les exclusions et la réservation (adresse unique comprise dans la plage et non exclue).";
   }
  });
  for(const hours of [12,9,3,1]){
   $("advance-"+hours).addEventListener("click",()=>{
    const result=apply("dhcp.advanceTime","srv-dhcp",{seconds:hours*3600});
    if(result.status==="applied")
     $("feedback").textContent="Horloge simulée avancée de "+hours+" h. Vérifie les échéances des baux et les états des postes.";
   });
  }
  $("toggle-server").addEventListener("click",()=>{
   const enabled=snapshot().objectsById["srv-dhcp"].config.dhcpEnabled;
   if(apply("dhcp.setServerEnabled","srv-dhcp",{enabled:!enabled}).status==="applied")
    $("feedback").textContent="Service DHCP "+(enabled?"arrêté.":"démarré.");
  });
  $("reset").addEventListener("click",()=>{
   engine=createEngine(scenario);fillPoolInputs();$("pool-feedback").textContent="Aucune modification enregistrée.";
   $("console").textContent="C:\\Users\\technicien>";
   pingAnimator.cancel();
   $("feedback").textContent="Laboratoire réinitialisé.";update();
  });
  $("ipconfig").addEventListener("click",()=>showIpconfig(false));
  $("ipconfig-all").addEventListener("click",()=>showIpconfig(true));
  $("console-pc").addEventListener("change",()=>{
   $("feedback").textContent="";
   pingAnimator.cancel();
   if($("console").textContent.includes("Configuration IP de Windows"))showIpconfig($("console").textContent.includes(">ipconfig /all"));
  });
  $("ping").addEventListener("click",()=>{
   const id=selected(),source=pc(id),target=snapshot().objectsById["printer-dhcp"];
   const result=engine.query({type:"network.ping",sourceId:id,targetId:"printer-dhcp"});
   pingAnimator.run({
     sourceName:source.name,sourceAddress:source.config.ipv4.address,
     targetAddress:target.config.ipv4.address,outcome:result,
   });
  });
  fillPoolInputs();update();$("feedback").textContent="Scénario chargé.";
 }catch(err){$("feedback").textContent="Erreur : "+err.message;}
}
start();
