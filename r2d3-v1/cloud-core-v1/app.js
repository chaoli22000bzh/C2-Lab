import {createCloudCore} from "./cloud-core-v1.js";
import {mountIdentityLogin} from "../../identity-access-v1/src/identity-login-ui-v1.js";
const $=id=>document.getElementById(id);
const service={url:"https://cloud.cybernet.example",enabled:true};
const accounts=[{id:"julie",login:"jmartin@example.test",password:"demo-julie",label:"Julie Martin",enabled:true,folders:[{id:"scan-j",path:"/Numerisations",files:[]}]},{id:"pierre",login:"pdupont@example.test",password:"demo-pierre",label:"Pierre Dupont",enabled:true,folders:[{id:"scan-p",path:"/Numerisations",files:[]}]}];
const observe=()=>({status:$("network").value==="dns"?"unreachable":$("network").value,...($("network").value==="dns"?{code:"dns_failure"}:{})});
let engine=createCloudCore({service,accounts,observe}),sessionId=null,control;
function show(r){$("feedback").textContent=r.message+(r.networkCode==="dns_failure"?" (DNS)":"");}
function folders(){const r=engine.listFolders({sessionId});$("folder").replaceChildren();if(r.success)for(const f of r.folders){const o=document.createElement("option");o.value=f.id;o.textContent=f.path;$("folder").append(o);}else show(r);}
function refresh(){const r=engine.listFiles({sessionId,folderId:$("folder").value});$("files").replaceChildren();if(r.success)for(const name of r.files){const li=document.createElement("li");li.textContent=name;$("files").append(li);}else show(r);return r;}
function mount(){control=mountIdentityLogin({root:$("login"),idleMs:0,authenticate:({login,password})=>{const r=engine.authenticate({url:service.url,login,password,sourceId:"client-demo"});show(r);if(r.success)sessionId=r.sessionId;return r;},disconnect:()=>{const r=engine.disconnect({sessionId});sessionId=null;return r;},onChange:s=>{$("operations").hidden=!s.identity;if(s.identity){folders();refresh();}else{$("files").replaceChildren();$("folder").replaceChildren();}}});}
mount();
$("enabled").onchange=()=>show(engine.setServiceEnabled($("enabled").checked));
$("deposit").onclick=()=>{const r=engine.deposit({sessionId,folderId:$("folder").value,file:$("file").value});if(r.success)refresh();show(r);};
$("refresh").onclick=()=>{const r=refresh();show(r);};
$("folder").onchange=refresh;
$("restore").onclick=()=>{const saved=JSON.parse(JSON.stringify(engine.exportState()));control.destroy();sessionId=null;engine=createCloudCore({saved,observe});mount();$("operations").hidden=true;$("enabled").checked=saved.service.enabled;$("feedback").textContent="";$("restoreStatus").textContent="Sauvegarde restaurée. Reconnectez-vous pour vérifier les fichiers.";};

function renderDemoAccounts(){
 const root=$("demo-accounts");
 for(const account of accounts){
  const card=document.createElement("div");card.className="demo-account";
  const title=document.createElement("strong");title.textContent=account.label;card.append(title);
  for(const [label,value] of [["Identifiant",account.login],["Mot de passe",account.password]]){
   const row=document.createElement("div");row.className="credential-row";
   const info=document.createElement("div"),caption=document.createElement("small"),code=document.createElement("code");
   caption.textContent=label;code.textContent=value;info.append(caption,code);
   const button=document.createElement("button");button.type="button";button.textContent="Copier";button.setAttribute("aria-label","Copier "+label.toLowerCase()+" de "+account.label);
   button.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(value);$("copy-status").textContent=label+" copié.";button.textContent="Copié";}
    catch{
     const field=document.createElement("textarea");field.value=value;field.style.cssText="position:fixed;left:0;top:0;opacity:0";document.body.append(field);field.focus();field.select();field.setSelectionRange(0,value.length);
     let success=false;try{success=document.execCommand("copy");}catch{}finally{field.remove();}
     $("copy-status").textContent=success?label+" copié.":"Copie impossible. Sélectionnez le texte manuellement.";
     if(success)button.textContent="Copié";
    }
   });
   row.append(info,button);card.append(row);
  }
  root.append(card);
 }
}
renderDemoAccounts();
