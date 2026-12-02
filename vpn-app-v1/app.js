import {createLab} from "./scenario.js?v=1.0.0";
const $=id=>document.getElementById(id);
let lab,cut=false;
function refresh(){
 $("remote").hidden=lab.mode!=="remote";$("smb").hidden=lab.service!=="smb";$("print").hidden=lab.service!=="print";
 $("topology").textContent=lab.source.name+" ("+lab.addresses[lab.source.id].address+") → "+(lab.mode==="remote"?"VPN nomade":"VPN site à site")+" → "+lab.target.name+" ("+lab.addresses[lab.target.id].address+")";
 $("state").textContent="WAN : "+(cut?"débranché":"branché")+(lab.mode==="remote"?" | VPN : "+(lab.session()?"connecté":"déconnecté"):"");
 $("credentials").textContent=lab.credentials?lab.credentials.username+" / "+lab.credentials.password:"";
 $("jobs").textContent=lab.jobs().map(j=>j.id+" : "+j.document+" | "+j.status).join("\n")||"Aucun travail";
}
function show(r){
 $("result").className=r?.success?"ok":"bad";
 $("result").textContent=(r?.success?"Réussi : ":"Refus : ")+(r?.reason||r?.message||r?.code||"Opération indisponible");
 if(r?.data?.effectiveLevel)$("result").textContent+=" | Permission effective : "+r.data.effectiveLevel;
 refresh();
}
function reset(){try{lab=createLab($("mode").value,$("service").value);cut=false;refresh();$("result").textContent="Scénario initialisé";$("result").className="";}catch(e){$("result").textContent="Erreur d’initialisation : "+e.message;$("result").className="bad";}}
function run(fn){try{show(fn());}catch(e){$("result").textContent="Erreur : "+e.message;$("result").className="bad";}}
$("reset").onclick=reset;$("mode").onchange=reset;$("service").onchange=reset;
$("connect").onclick=()=>run(()=>lab.connect());$("disconnect").onclick=()=>run(()=>{lab.disconnect();return {success:true,message:"VPN déconnecté"};});
$("cut").onclick=()=>run(()=>{const r=lab.cut();if(r.success)cut=true;return r;});
$("repair").onclick=()=>run(()=>{const r=lab.repair();if(r.success)cut=false;return r;});
$("ping").onclick=()=>run(()=>lab.ping());$("access").onclick=()=>run(()=>lab.smb());$("submit").onclick=()=>run(()=>lab.submit());$("advance").onclick=()=>run(()=>lab.advance());
reset();
