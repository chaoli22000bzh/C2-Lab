import test from "node:test";
import assert from "node:assert/strict";
import {createLab} from "./scenario.js";
for(const mode of ["remote","site"]){
 test(mode+" SMB real ACL and WAN recovery",()=>{
  const lab=createLab(mode,"smb");
  if(mode==="remote"){assert.equal(lab.smb().success,false);assert.equal(lab.connect().success,true);}
  assert.equal(lab.smb().success,true,JSON.stringify(lab.smb()));
  assert.equal(lab.smb().data.effectiveLevel,"write");
  assert.equal(lab.cut().success,true);
  assert.equal(lab.smb().code,"server_unreachable");
  assert.equal(lab.repair().success,true);
  assert.equal(lab.smb().success,true);
 });
 test(mode+" real print queue during WAN interruption",()=>{
  const lab=createLab(mode,"print");
  if(mode==="remote"){assert.equal(lab.submit().success,false);assert.equal(lab.connect().success,true);}
  assert.equal(lab.submit().success,true);
  assert.equal(lab.cut().success,true);
  assert.equal(lab.submit().success,false);
  assert.equal(lab.jobs().length,1);
  assert.equal(lab.advance().success,true);
  assert.equal(lab.advance().code,"job_printed");
  assert.equal(lab.repair().success,true);
  assert.equal(lab.submit().success,true);
  assert.equal(lab.jobs().length,2);
 });
}
