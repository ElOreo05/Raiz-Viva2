'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash, randomBytes } = require('node:crypto');
const { crearPuertaDocentes } = require('../src/middlewares/demo-invitacion.middleware');
const origen = 'https://demo.example.test';
function setup() {
    let now = Date.now();
    const codigo = randomBytes(16).toString('base64url');
    const hashes = createHash('sha256').update(codigo).digest('hex');
    const gate = crearPuertaDocentes({origen, hashes, vence:new Date(now+2*3600_000).toISOString(), ahora:()=>now, parseForm:(req,res,cb)=>cb()});
    const call = ({path='/',method='GET',secure=true,host='demo.example.test',origin=origen,body,contentType='application/x-www-form-urlencoded',cookie=''}={}) => {
        const out = {headers:{},status:200,passed:false};
        const req = {path,method,secure,body,headers:{cookie},get:k=>({'host':host,'Origin':origin}[k]),is:v=>contentType===v};
        const res = {set(k,v){out.headers[k]=v;return this;},status(n){out.status=n;return this;},type(){return this;},send(v){out.body=v;return this;},json(v){out.body=v;return this;},sendStatus(n){out.status=n;return this;},redirect(n,v){out.status=n;out.location=v;return this;}};
        gate(req,res,()=>{out.passed=true;}); return out;
    };
    const login = () => call({path:'/acceso-docentes',method:'POST',body:{codigo}});
    const getCookie = r => r.headers['Set-Cookie'].split(';')[0];
    return {call,login,getCookie,codigo,tick:ms=>now+=ms};
}
test('el sitio, API e imágenes no son accesibles sin invitación',()=>{
    const {call}=setup();
    assert.equal(call().location,'/acceso-docentes');
    assert.equal(call({path:'/assets/js/main.js'}).passed,false);
    assert.equal(call({path:'/img/uploads/1-pub-2.jpg'}).passed,false);
    assert.equal(call({path:'/api/publicaciones'}).status,401);
});
test('formulario público sin secretos y sin caché',()=>{
    const {call,codigo}=setup(); const r=call({path:'/acceso-docentes'});
    assert.equal(r.status,200);assert.ok(!r.body.includes(codigo));assert.match(r.headers['Cache-Control'],/no-store/);
});
test('rechaza HTTP y host incorrecto',()=>{
    const {call}=setup();assert.equal(call({secure:false}).status,403);assert.equal(call({host:'otro.example.test'}).status,403);
});
test('rechaza origen cruzado y formato incorrecto',()=>{
    const {call,codigo}=setup();
    for(const extra of [{origin:'https://otro.example.test'},{contentType:'application/json'}]) assert.equal(call({path:'/acceso-docentes',method:'POST',body:{codigo},...extra}).status,403);
});
test('código válido genera cookie protegida; sesión permite sitio y API',()=>{
    const {call,login,getCookie}=setup(); const r=login(); assert.equal(r.status,303); assert.equal(r.location,'/');
    assert.match(r.headers['Set-Cookie'],/^__Host-raizviva-demo=[a-f0-9]{64}; Path=\/; Max-Age=3600; Secure; HttpOnly; SameSite=Strict$/);
    const cookie=getCookie(r); assert.ok(call({cookie}).passed);assert.ok(call({path:'/api/publicaciones',cookie}).passed);
});
test('la invitación es de un uso; cookie alterada o duplicada rechazada',()=>{
    const {call,login,getCookie}=setup(); const cookie=getCookie(login());
    assert.equal(login().status,401);
    assert.equal(call({cookie:cookie+'; '+cookie}).passed,false);
    assert.equal(call({cookie:'__Host-raizviva-demo='+'0'.repeat(64)}).passed,false);
});
test('bloquea cambios administrativos y POST desconocidos',()=>{
    const {call,login,getCookie}=setup(); const cookie=getCookie(login());
    for(const method of ['PUT','PATCH','DELETE'])assert.equal(call({cookie,path:'/api/productos/123',method}).status,403);
    assert.equal(call({cookie,path:'/api/admin',method:'POST'}).status,403);
    assert.ok(call({cookie,path:'/api/vivian',method:'POST'}).passed);
    assert.ok(call({cookie,path:'/api/publicaciones/0123456789abcdef01234567/comentarios',method:'POST'}).passed);
});
test('sesión expira después de una hora',()=>{
    const {call,login,getCookie,tick}=setup();const cookie=getCookie(login());tick(3600_000);assert.equal(call({cookie}).passed,false);
});
test('vencimiento de demo invalida también el formulario',()=>{
    const {call,login,getCookie,tick}=setup();const cookie=getCookie(login());tick(7200_000);assert.equal(call({cookie}).status,403);assert.equal(call({path:'/acceso-docentes'}).status,403);
});
test('cierre de demo invalida token del lado servidor',()=>{
    const {call,login,getCookie}=setup();const cookie=getCookie(login());assert.equal(call({cookie,path:'/salir-demo',method:'POST'}).status,303);assert.equal(call({cookie}).passed,false);
});
test('limitación global de intentos',()=>{
    const {call,login,tick}=setup();for(let i=0;i<30;i++) assert.equal(call({path:'/acceso-docentes',method:'POST',body:{codigo:'incorrecto'}}).status,401);
    assert.equal(login().status,429);tick(60_000);assert.equal(login().status,303);
});
test('no permite iniciar con configuración incompleta o vencida',()=>{
    assert.throws(()=>crearPuertaDocentes({origen,hashes:'',vence:'',parseForm:()=>{}}));
    assert.throws(()=>crearPuertaDocentes({origen,hashes:'a'.repeat(64),vence:new Date(Date.now()-1).toISOString(),parseForm:()=>{}}));
});
