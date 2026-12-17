'use strict';
const { randomBytes, createHash } = require('node:crypto');
const cantidad = Number(process.argv[2] || '4');
const minutos = Number(process.argv[3] || '120');
if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 24 || !Number.isInteger(minutos) || minutos < 5 || minutos > 720) {
    console.error('Uso: node scripts/generar-invitaciones.cjs [1-24] [5-720 minutos]');
    process.exit(1);
}
const codigos = Array.from({length:cantidad}, () => randomBytes(16).toString('base64url'));
console.log('CÓDIGOS PRIVADOS (entrega uno por docente, no los compartas en Git ni capturas):');
codigos.forEach((c,i) => console.log('Docente ' + (i+1) + ': ' + c));
console.log('\nVariables para el .env.development de la instancia aislada:');
console.log('DEMO_INVITACION_HASHES=' + codigos.map(c => createHash('sha256').update(c).digest('hex')).join(','));
console.log('DEMO_INVITACION_VENCE=' + new Date(Date.now() + minutos * 60_000).toISOString());
