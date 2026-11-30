import test from "node:test";
import assert from "node:assert/strict";
import {createLoginControl} from "../src/identity-login-ui-v1.js";
import {start} from "./fixture.mjs";
test("Connexion individuelle : moteur existant, compte de domaine puis compte local",()=>{
 const {engine}=start();let sessionId;
 const control=createLoginControl({authenticate({login,password}){const a=engine.query({type:"account.list"}).data.items.find(a=>a.login===login&&a.ownerId===(login==="julie"?"domain-1":"asset-pc01"));if(!a||password!=="fictif")return {success:false};const r=engine.command({type:"session.open",params:{machineId:"asset-pc01",accountId:a.id,credentialRevision:0}});if(!r.success)return r;sessionId=r.data.session.id;return {success:true,identity:{accountId:a.id,label:login,password}};},disconnect(){return engine.command({type:"session.close",actorSessionId:sessionId,params:{sessionId}});}});
 assert.equal(control.login("julie","bad"),false);assert.equal(control.snapshot().identity,null);assert.equal(control.login("julie","fictif"),true);assert.deepEqual(control.snapshot().identity,{accountId:"account-2",label:"julie"});assert.equal(control.login("Administrateur","fictif"),false);assert.equal(control.logout(),true);assert.equal(control.login("Administrateur","fictif"),true);assert.equal(control.snapshot().identity.accountId,"account-3");control.destroy();assert.equal(control.snapshot().identity,null);
});
test("Inactivité configurable et effacement de l'identité",()=>{let cb,reason;const c=createLoginControl({authenticate:()=>({success:true,identity:{accountId:"a",label:"Alice"}}),disconnect:(_,r)=>{reason=r;return {success:true}},idleMs:500,schedule:f=>{cb=f;return 1},cancel:()=>{cb=null}});c.login("alice","secret");c.touch();cb();assert.equal(reason,"inactive");assert.equal(c.snapshot().identity,null);assert.equal(c.snapshot().feedback,"Déconnexion automatique.");});
test("Refus et exception ne divulguent pas les secrets",()=>{const c=createLoginControl({authenticate:()=>{throw Error("secret")}});assert.equal(c.login("a","secret"),false);assert.equal(JSON.stringify(c.snapshot()).includes("secret"),false);});
