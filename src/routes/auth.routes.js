
'use strict';

const express = require('express');
const { rateLimit } = require('express-rate-limit');

const {
    registrarUsuario,
    iniciarSesion,
    obtenerSesion,
    cerrarSesion
} = require('../controllers/auth.controller');

const {
    requiereAutenticacion
} = require('../middlewares/auth.middleware');

const router = express.Router();

const limitarRegistro = rateLimit({
    windowMs: 5 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        error: 'Demasiados intentos de registro. Espera unos minutos.'
    }
});

const limitarLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        error: 'Demasiados intentos de acceso. Intenta más tarde.'
    }
});

router.post(
    '/usuarios',
    limitarRegistro,
    registrarUsuario
);

router.post(
    '/login',
    limitarLogin,
    iniciarSesion
);

router.get(
    '/sesion',
    requiereAutenticacion,
    obtenerSesion
);

router.post(
    '/logout',
    cerrarSesion
);

module.exports = router;
