
'use strict';

const session = require('express-session');
const { MongoStore } = require('connect-mongo');

const SESSION_DURATION = 8 * 60 * 60 * 1000;
const SESSION_COOKIE_NAME = 'raizviva.sid';

function crearMiddlewareSesion(config, clienteMongo) {
    const segura = config.SECURE_COOKIES === true;

    if (!clienteMongo) {
        throw new Error('Cliente MongoDB no disponible.');
    }

    if (!/^[a-f0-9]{128}$/i.test(config.SESSION_SECRET || '')) {
        throw new Error('SESSION_SECRET inválido.');
    }

    const store = MongoStore.create({
        client: clienteMongo,
        dbName: config.MONGODB_DB_NAME,
        collectionName: 'sessions',
        ttl: SESSION_DURATION / 1000,
        autoRemove: 'native'
    });

    store.on('error', (error) => {
        console.error('[SESSION]', error.name);
    });

    return session({
        name: segura ? '__Host-' + SESSION_COOKIE_NAME : SESSION_COOKIE_NAME,
        secret: config.SESSION_SECRET,
        store,

        resave: false,
        saveUninitialized: false,
        rolling: false,

        cookie: {
            httpOnly: true,
            secure: segura,
            sameSite: 'lax',
            maxAge: SESSION_DURATION,
            path: '/'
        }
    });
}

function establecerSesion(req, usuario) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((error) => {
            if (error) return reject(error);

            req.session.usuarioId = String(usuario._id);
            req.session.autenticadoEn = Date.now();

            req.session.save((error) => {
                if (error) return reject(error);
                resolve();
            });
        });
    });
}

function destruirSesion(req) {
    return new Promise((resolve, reject) => {
        if (!req.session) return resolve();

        req.session.destroy((error) => {
            if (error) return reject(error);
            resolve();
        });
    });
}

module.exports = {
    crearMiddlewareSesion,
    establecerSesion,
    destruirSesion,
    SESSION_COOKIE_NAME,
    SESSION_DURATION
};
