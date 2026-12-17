'use strict';
// Prueba del cargador aislado: sustituye solo lectura y parse de archivo por datos sintéticos.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../src/config/env.js'),'utf8');
const crypto=require('node:crypto');
const valid = {
  NODE_ENV:'demo', PORT:'3101', DEMO_HTTPS:'true',
  APP_ORIGIN:'https://raizviva-demo.amkiwi.com',
  MONGODB_URI:'mongodb+srv://demo.invalid/raizviva_demo',
  MONGODB_DB_NAME:'raizviva_demo',
  SESSION_SECRET:crypto.randomBytes(64).toString('hex'),
  DEMO_INVITACION_HASHES:crypto.randomBytes(32).toString('hex'),
  DEMO_INVITACION_VENCE:new Date(Date.now()+3600_000).toISOString()
};
function load(overrides={}, mode='demo') {
  const actual={...valid,...overrides};
  const sandbox={__dirname:path.join(__dirname,'../src/config'),module:{exports:{}},process:{env:{NODE_ENV:mode}},URL,require(id){
    if(id==='node:fs') return {existsSync:()=>true,readFileSync:()=>''};
    if(id==='dotenv') return {parse:()=>actual};
    return require(id);
  }};
  vm.runInNewContext(src,sandbox);
  return sandbox.module.exports.cargarEntorno();
}
test('demo obliga base, puerto, HTTPS y origen aislados',()=>{
  const c=load(); assert.equal(c.PORT,3101);assert.equal(c.MONGODB_DB_NAME,'raizviva_demo');
  assert.equal(c.HOST,'127.0.0.1');assert.equal(c.SECURE_COOKIES,true);
  assert.equal(c.OLLAMA_API_URL,'http://127.0.0.1:11434/api/generate');
  assert.equal(c.CF_ACCESS_CLIENT_SECRET,'');
});
test('demo rechaza base dev, URI dev y puerto dev',()=>{
  for(const changes of [{MONGODB_DB_NAME:'raizviva_dev'},{MONGODB_URI:'mongodb+srv://demo.invalid/raizviva_dev'},{PORT:'3100'}]) assert.throws(()=>load(changes));
});
test('demo rechaza HTTP y hostname del equipo',()=>{
  assert.throws(()=>load({DEMO_HTTPS:'false'}));
  assert.throws(()=>load({APP_ORIGIN:'https://raizviva.amkiwi.com'}));
});
test('desarrollo no puede apropiarse del puerto demo',()=>{
  assert.throws(()=>load({NODE_ENV:'development',MONGODB_DB_NAME:'raizviva_dev',MONGODB_URI:'mongodb+srv://demo.invalid/raizviva_dev',PORT:'3101'},'development'));
});
