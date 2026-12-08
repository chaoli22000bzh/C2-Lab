import {createLab} from "./scenario.js?v=1.1.1";
import {mountRemoteVpnClient} from "../r2d3-v1/router-vpn-client-ui-v1.js?v=vpn-ip-1.0.0";
const $=id=>document.getElementById(id);
let lab,vpn,cut=false;
const messages={access_granted:"Dossier ouvert.",file_opened:"Document ouvert.",server_unreachable:"Le chemin réseau est inaccessible.",network_status_unknown:"Chemin réseau non déterminé.",service_unavailable:"Service SMB indisponible.",share_not_found:"Partage réseau introuvable.",file_not_found:"Fichier introuvable.",ntfs_insufficient_permission:"Accès refusé : permissions NTFS.",share_insufficient_permission:"Accès refusé : permissions de partage.",job_queued:"Travail reçu et placé en attente.",job_processing:"Impression en cours.",job_printed:"Document imprimé.",vpn_required:"Connexion VPN requise."};
function show(id,r){const el=$(id);el.className=r?.success?"ok":"bad";el.textContent=(r?.success?"":"Échec : ")+(messages[r?.code]||r?.reason||r?.message||r?.code||"Opération indisponible");}
function clearFiles(){ $("files").replaceChildren();$("document").hidden=true;$("document").textContent="";}
function refresh(){ $("state").textContent="WAN : "+(cut?"débranché":"branché")+(lab.mode==="remote"?" | Session VPN : "+(lab.session()?"connectée":"déconnectée"):"");$("cut").disabled=cut;$("repair").disabled=!cut;$("jobs").textContent=lab.jobs().map(j=>j.id+" : "+j.document+" | "+j.status).join("\n")||"Aucun travail"; }
function copy(value,button){navigator.clipboard?.writeText(value).then(()=>{button.textContent="Copié";}).catch(()=>{button.textContent="Copie indisponible";});}
function reset(){try{vpn?.destroy();vpn=null;lab=createLab($("mode").value,$("service").value);cut=false;
 $("remote").hidden=lab.mode!=="remote";$("site").hidden=lab.mode!=="site";$("smb").hidden=lab.service!=="smb";$("print").hidden=lab.service!=="print";$("queue").hidden=lab.service!=="print";
 $("computer").textContent=lab.source.name+" | "+lab.addresses[lab.source.id].address;
 $("topology").textContent=lab.source.name+" → "+(lab.mode==="remote"?"VPN nomade":"VPN site à site")+" → "+lab.target.name+" ("+lab.addresses[lab.target.id].address+")";
 $("unc").value="";$("share-address").textContent=lab.unc;$("printer").textContent=lab.target.name+" ("+lab.addresses[lab.target.id].address+") | TCP 9100";clearFiles();
 for(const [id,msg] of [["smb-result","Aucun dossier ouvert."],["print-result","Prêt."],["queue-result","Prêt."],["network-result","Aucune intervention."]]){$(id).className="";$(id).textContent=msg;}
 $("credentials").replaceChildren();if(lab.vpnOptions){vpn=mountRemoteVpnClient({root:$("vpn"),...lab.vpnOptions});for(const [label,value] of [["Serveur",lab.credentials.serverAddress],["Identifiant",lab.credentials.username],["Mot de passe",lab.credentials.password]]){const row=document.createElement("p"),btn=document.createElement("button");btn.type="button";btn.textContent="Copier";btn.onclick=()=>copy(value,btn);row.append(label+" : "+value+" ",btn);$("credentials").append(row);}}
 refresh();}catch(e){show("network-result",{message:"Erreur d’initialisation : "+e.message});}}
function run(id,fn){try{const r=fn();show(id,r);refresh();return r;}catch(e){show(id,{message:e.message});}}
$("reset").onclick=reset;$("mode").onchange=reset;$("service").onchange=reset;
$("vpn").addEventListener("submit",()=>{clearFiles();refresh();});$("vpn").addEventListener("click",e=>{if(e.target.closest('[data-vpn-action="disconnect"]')){clearFiles();refresh();}});
$("copy-share").onclick=()=>copy(lab.unc,$("copy-share"));
$("share-form").onsubmit=e=>{e.preventDefault();clearFiles();const path=$("unc").value;const r=run("smb-result",()=>lab.openShare(path));if(!r?.success)return;for(const f of r.files){const b=document.createElement("button");b.type="button";b.className="file";b.textContent="📄 "+f.name;b.onclick=()=>{const result=run("smb-result",()=>lab.readFile(path,f.id));$("document").hidden=!result?.success;$("document").textContent=result?.success?result.file.content:"";};$("files").append(b);}};
$("cut").onclick=()=>run("network-result",()=>{const r=lab.cut();if(r.success){cut=true;clearFiles();$("smb-result").textContent="Liaison interrompue. Ouvrir à nouveau le dossier.";vpn?.refresh();}return r;});
$("repair").onclick=()=>run("network-result",()=>{const r=lab.repair();if(r.success){cut=false;vpn?.refresh();}return r;});
$("ping").onclick=()=>run("network-result",()=>lab.ping());$("submit").onclick=()=>run("print-result",()=>lab.submit());$("advance").onclick=()=>run("queue-result",()=>lab.advance());
reset();
