'use strict';

const LIMITS = Object.freeze({
    minNameLength: 2,
    maxNameLength: 80,
    maxEmailBytes: 254,
    minPasswordLength: 15,
    maxPasswordBytes: 1024
});

function isValidBody(body) {
    return (
        body !== null &&
        typeof body === 'object' &&
        !Array.isArray(body) &&
        (
            Object.getPrototypeOf(body) === Object.prototype ||
            Object.getPrototypeOf(body) === null
        )
    );
}

function hasUnknownFields(body, allowed) {
    return Object.keys(body).some(
        key => !allowed.includes(key)
    );
}

function normalizeEmail(email) {
    if (typeof email !== 'string') {
        return null;
    }

    const normalized = email.trim().toLowerCase();

    if (
        Buffer.byteLength(normalized, 'utf8') >
        LIMITS.maxEmailBytes
    ) {
        return null;
    }

    const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
        !pattern.test(normalized) ||
        /[\u0000-\u001F\u007F]/.test(normalized)
    ) {
        return null;
    }

    return normalized;
}

function normalizeName(name) {
    if (typeof name !== 'string') {
        return null;
    }

    const normalized = name.trim().normalize('NFC');
    const length = Array.from(normalized).length;

    if (
        length < LIMITS.minNameLength ||
        length > LIMITS.maxNameLength ||
        /[\u0000-\u001F\u007F]/.test(normalized)
    ) {
        return null;
    }

    return normalized;
}

function isValidPassword(password, registration = false) {
    if (typeof password !== 'string') {
        return false;
    }

    const length = Array.from(password).length;
    const bytes = Buffer.byteLength(password, 'utf8');

    if (
        length === 0 ||
        bytes > LIMITS.maxPasswordBytes ||
        /[\uD800-\uDFFF]/u.test(password)
    ) {
        return false;
    }

    if (
        registration &&
        length < LIMITS.minPasswordLength
    ) {
        return false;
    }

    return true;
}

function failure(errors) {
    return {
        valid: false,
        errors
    };
}

function validateRegistration(body) {
    if (!isValidBody(body)) {
        return failure(['Solicitud no valida']);
    }

    const errors = [];

    if (hasUnknownFields(
        body,
        ['nombre', 'correo', 'password']
    )) {
        errors.push('Campos no permitidos');
    }

    const nombre = normalizeName(body.nombre);
    const correo = normalizeEmail(body.correo);

    if (!nombre) {
        errors.push('Nombre no valido');
    }

    if (!correo) {
        errors.push('Correo no valido');
    }

    if (!isValidPassword(body.password, true)) {
        errors.push('Contrasena no valida');
    }

    if (errors.length > 0) {
        return failure(errors);
    }

    return {
        valid: true,
        data: {
            nombre,
            correo,
            password: body.password
        }
    };
}

function validateLogin(body) {
    if (!isValidBody(body)) {
        return failure(['Solicitud no valida']);
    }

    const errors = [];

    if (hasUnknownFields(
        body,
        ['correo', 'password']
    )) {
        errors.push('Campos no permitidos');
    }

    const correo = normalizeEmail(body.correo);

    if (!correo) {
        errors.push('Correo no valido');
    }

    if (!isValidPassword(body.password)) {
        errors.push('Contrasena no valida');
    }

    if (errors.length > 0) {
        return failure(errors);
    }

    return {
        valid: true,
        data: {
            correo,
            password: body.password
        }
    };
}

module.exports = {
    validateRegistration,
    validateLogin
};
