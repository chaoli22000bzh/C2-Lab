import assert from "node:assert/strict";
import {chromium} from "playwright";
const browser=await chromium.launch({headless:true});
try {
 for(const [colorScheme,viewport] of [["light",{width:1100,height:850}],["dark",{width:390,height:844}]]){
  const page=await browser.newPage({colorScheme,viewport});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("http://127.0.0.1:8765/r2d3-v1/cloud-core-v1/");
  await page.context().grantPermissions(["clipboard-read","clipboard-write"]);
  for(const [label,expected] of [["Copier identifiant de Julie Martin","jmartin@example.test"],["Copier mot de passe de Julie Martin","demo-julie"],["Copier identifiant de Pierre Dupont","pdupont@example.test"],["Copier mot de passe de Pierre Dupont","demo-pierre"]]){
   await page.getByRole("button",{name:label,exact:true}).click();
   await page.waitForFunction(()=>document.getElementById("copy-status").textContent.includes("copié"));
   assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),expected);
  }

  async function login(user="jmartin",password="demo-julie"){
   await page.locator('[name=login]').fill(user+"@example.test");
   await page.locator('[name=password]').fill(password);
   await page.getByRole("button",{name:"Se connecter",exact:true}).click();
   await page.locator("#operations").waitFor({state:"visible"});
  }
  await login();
  await page.locator("#deposit").click();
  assert.match(await page.locator("#files").innerText(),/scan001.pdf/);
  await page.locator("#network").selectOption("dns");
  await page.locator("#file").fill("scan002.pdf");
  await page.locator("#deposit").click();
  assert.match(await page.locator("#feedback").innerText(),/DNS/);
  await page.locator("#network").selectOption("reachable");
  await page.locator("#refresh").click();
  assert.equal(await page.locator("#files li").count(),1);
  await page.locator("#deposit").click();
  assert.equal(await page.locator("#files li").count(),2);
  await page.getByRole("button",{name:"Se déconnecter",exact:true}).click();
  await login("pdupont","demo-pierre");
  assert.equal(await page.locator("#files li").count(),0);
  await page.locator("#restore").click();
  await login();
  assert.equal(await page.locator("#files li").count(),2);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.equal(await page.evaluate(()=>getComputedStyle(document.body).backgroundColor),colorScheme==="dark"?"rgb(17, 22, 32)":"rgb(244, 246, 250)");
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log("Cloud navigateur : clair PC et sombre mobile, dépôt, incident, isolation et restauration conformes.");
} finally {await browser.close();}
