
'use strict';

const Usuario = require('../models/user.model');

const {
    hashPassword,
    verifyPassword
} = require('../services/password.service');

const {
    validateRegistration,
    validateLogin
} = require('../validators/auth.validator');

const {
    establecerSesion,
    destruirSesion,
    SESSION_COOKIE_NAME
} = require('../middlewares/session.middleware');

function usuarioPublico(usuario) {
    return {
        id: String(usuario._id),
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol
    };
}

// Registro de usuarios
async function registrarUsuario(req, res) {
    try {
        const resultado = validateRegistration(req.body);

        if (!resultado.valid) {
            return res.status(400).json({
                error: 'Datos de registro inválidos.',
                detalles: resultado.errors
            });
        }

        const { nombre, correo, password } = resultado.data;

        const existente = await Usuario.exists({ correo });

        if (existente) {
            return res.status(409).json({
                error: 'No se pudo registrar esta cuenta.'
            });
        }

        const passwordHash = await hashPassword(password);

        const usuario = await Usuario.create({
            nombre,
            correo,
            passwordHash,
            rol: 'usuario',
            activo: true
        });
        await establecerSesion(req, usuario);
        return res.status(201).json({
            usuario: usuarioPublico(usuario)
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                error: 'No se pudo registrar esta cuenta.'
            });
        }

        console.error(
            '[AUTH] Error de registro:',
            error.name
        );

        return res.status(500).json({
            error: 'No se pudo completar el registro.'
        });
    }
}

// Inicio de sesión
async function iniciarSesion(req, res) {
    try {
        const resultado = validateLogin(req.body);

        if (!resultado.valid) {
            return res.status(400).json({
                error: 'Datos de acceso inválidos.'
            });
        }

        const { correo, password } = resultado.data;

        const usuario = await Usuario
            .findOne({ correo })
            .select('+passwordHash');

        if (
            !usuario ||
            !usuario.activo ||
            !usuario.passwordHash
        ) {
            return res.status(401).json({
                error: 'Correo o contraseña incorrectos.'
            });
        }

        const passwordValido = await verifyPassword(
            password,
            usuario.passwordHash
        );

        if (!passwordValido) {
            return res.status(401).json({
                error: 'Correo o contraseña incorrectos.'
            });
        }

        await Usuario.updateOne(
            { _id: usuario._id },
            {
                $set: {
                    ultimo_acceso: new Date()
                }
            }
        );
        await establecerSesion(req, usuario);
        return res.status(200).json({
            usuario: usuarioPublico(usuario)
        });

    } catch (error) {
        console.error(
            '[AUTH] Error de autenticación:',
            error.name
        );

        return res.status(500).json({
            error: 'No se pudo iniciar sesión.'
        });
    }
}
function obtenerSesion(req, res) {
    return res.status(200).json({
        usuario: req.usuario
    });
}

async function cerrarSesion(req, res) {
    try {
        await destruirSesion(req);

        const segura = req.app.locals.secureCookies === true;
        res.clearCookie(segura ? '__Host-' + SESSION_COOKIE_NAME : SESSION_COOKIE_NAME, {
            path: '/',
            httpOnly: true,
            sameSite: 'lax',
            secure: segura
        });

        return res.status(200).json({
            mensaje: 'Sesión cerrada correctamente.'
        });

    } catch (error) {
        console.error('[AUTH] Error al cerrar sesión:', error.name);

        return res.status(500).json({
            error: 'No se pudo cerrar la sesión.'
        });
    }
}
module.exports = {
    registrarUsuario,
    iniciarSesion,
    obtenerSesion,
    cerrarSesion
};
