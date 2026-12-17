
'use strict';

const Usuario = require('../models/user.model');
const { SESSION_DURATION } = require('./session.middleware');

async function requiereAutenticacion(req, res, next) {
    try {
        const id = req.session?.usuarioId;
        const inicio = req.session?.autenticadoEn;

        if (
            typeof id !== 'string' ||
            !/^[a-f0-9]{24}$/i.test(id) ||
            !Number.isFinite(inicio) ||
            Date.now() - inicio >= SESSION_DURATION
        ) {
            return res.status(401).json({
                error: 'Debes iniciar sesión.'
            });
        }

        const usuario = await Usuario
            .findById(id)
            .select('_id nombre correo rol activo');

        if (!usuario || !usuario.activo) {
            return res.status(401).json({
                error: 'Sesión no válida.'
            });
        }

        req.usuario = {
            id: String(usuario._id),
            nombre: usuario.nombre,
            correo: usuario.correo,
            rol: usuario.rol
        };

        return next();

    } catch (error) {
        console.error('[AUTH]', error.name);

        return res.status(500).json({
            error: 'No se pudo verificar la sesión.'
        });
    }
}

function requiereRol(...rolesPermitidos) {
    return (req, res, next) => {
        if (!req.usuario) {
            return res.status(401).json({
                error: 'Debes iniciar sesión.'
            });
        }

        if (!rolesPermitidos.includes(req.usuario.rol)) {
            return res.status(403).json({
                error: 'No tienes permisos para esta operación.'
            });
        }

        return next();
    };
}

module.exports = {
    requiereAutenticacion,
    requiereRol
};
