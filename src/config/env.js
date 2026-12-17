
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '../..');

function cargarEntorno() {
    const modo = process.env.NODE_ENV;

    const configuraciones = {
        development: {
            archivo: '.env.development',
            base: 'raizviva_dev',
            puerto: 3100
        },
        demo: {
            archivo: '.env.demo',
            base: 'raizviva_demo',
            puerto: 3101
        },
        production: {
            archivo: '.env.production',
            base: 'raices_culturales',
            puerto: 3000
        }
    };

    if (!Object.hasOwn(configuraciones, modo)) {
        throw new Error(
            'NODE_ENV debe ser development, demo o production.'
        );
    }

    const config = configuraciones[modo];
    const archivo = path.join(ROOT_DIR, config.archivo);

    if (!fs.existsSync(archivo)) {
        throw new Error(
            `No existe el archivo ${config.archivo}`
        );
    }

    const env = dotenv.parse(
        fs.readFileSync(archivo)
    );

    if (env.NODE_ENV !== modo) {
        throw new Error(
            'El archivo no corresponde al entorno activo.'
        );
    }

    if (!env.MONGODB_URI?.trim()) {
        throw new Error(
            'Falta configurar MONGODB_URI.'
        );
    }

    if (env.MONGODB_DB_NAME !== config.base) {
        throw new Error(
            'Base de datos no autorizada para este entorno.'
        );
    }

    let uri;

    try {
        uri = new URL(env.MONGODB_URI);
    } catch {
        throw new Error('URI de MongoDB inválida.');
    }

    if (
        !['mongodb:', 'mongodb+srv:'].includes(uri.protocol) ||
        uri.pathname !== `/${config.base}`
    ) {
        throw new Error(
            'La URI no corresponde a la base autorizada.'
        );
    }

    const puerto = Number(env.PORT || config.puerto);

    if (
        !Number.isInteger(puerto) ||
        puerto < 1024 ||
        puerto > 65535
    ) {
        throw new Error('Puerto inválido.');
    }

    if (!/^[a-f0-9]{128}$/i.test(env.SESSION_SECRET || '')) {
        throw new Error(
            'SESSION_SECRET no está configurado correctamente.'
        );
    }
    const demoHttps = env.DEMO_HTTPS || 'false';
    if (!['true', 'false'].includes(demoHttps)) {
        throw new Error('DEMO_HTTPS inválido.');
    }
    const modoDocentes = modo === 'demo';
    if (modoDocentes && (demoHttps !== 'true' || puerto !== 3101)) {
        throw new Error('Demo requiere HTTPS y puerto 3101.');
    }
    if (!modoDocentes && puerto === 3101) {
        throw new Error('Puerto reservado para la demo docente.');
    }
    const https = modo === 'production' || demoHttps === 'true';
    const origenLocal = `http://127.0.0.1:${puerto}`;
    const origen = env.APP_ORIGIN || (https ? '' : origenLocal);
    const origenHttps = modoDocentes
        ? 'https://raizviva-demo.amkiwi.com'
        : 'https://raizviva.amkiwi.com';
    if (https ? origen !== origenHttps : origen !== origenLocal) {
        throw new Error('APP_ORIGIN no autorizado.');
    }

    return Object.freeze({
        DEMO_HTTPS: demoHttps === 'true',
        DEMO_INVITACION_HASHES: modoDocentes ? (env.DEMO_INVITACION_HASHES || '') : '',
        DEMO_INVITACION_VENCE: modoDocentes ? (env.DEMO_INVITACION_VENCE || '') : '',
        SECURE_COOKIES: https,
        APP_ORIGIN: origen,
        SESSION_SECRET: env.SESSION_SECRET,
        MODERACION_API_URL: 'http://127.0.0.1:8000/moderar',
        MODERACION_TIMEOUT_MS: 10000,
        MINUTOS_BLOQUEO_COMENTARIO: 10,
        OLLAMA_TIMEOUT_MS: 120000,
        NODE_ENV: modo,
        HOST: '127.0.0.1',
        PORT: puerto,
        MONGODB_URI: env.MONGODB_URI,
        MONGODB_DB_NAME: config.base,
        OLLAMA_API_URL: modoDocentes ? 'http://127.0.0.1:11434/api/generate' : (env.OLLAMA_API_URL || ''),
        CF_ACCESS_CLIENT_ID: modoDocentes ? '' : (env.CF_ACCESS_CLIENT_ID || ''),
        CF_ACCESS_CLIENT_SECRET: modoDocentes ? '' : (env.CF_ACCESS_CLIENT_SECRET || ''),
        STORAGE_DIR: path.join(
            ROOT_DIR,
            'storage',
            modo
        )
    });
}

module.exports = { cargarEntorno };
