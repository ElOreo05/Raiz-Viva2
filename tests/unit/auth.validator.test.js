'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    validateRegistration,
    validateLogin
} = require('../../src/validators/auth.validator');

const USER = {
    nombre: 'Usuario de prueba',
    correo: 'usuario@example.com',
    password: ['Contrasena', 'Ficticia', '2026'].join('-')
};

test('Acepta un registro valido', () => {
    assert.equal(
        validateRegistration(USER).valid,
        true
    );
});

test('Normaliza el correo', () => {
    const result = validateRegistration({
        ...USER,
        correo: ' USUARIO@EXAMPLE.COM '
    });

    assert.equal(result.valid, true);
    assert.equal(
        result.data.correo,
        'usuario@example.com'
    );
});

test('Normaliza el nombre', () => {
    const result = validateRegistration({
        ...USER,
        nombre: '  Usuario de prueba  '
    });

    assert.equal(result.data.nombre, USER.nombre);
});

test('Rechaza nombres vacios', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            nombre: ''
        }).valid,
        false
    );
});

test('Rechaza correos invalidos', () => {
    for (const correo of [
        '',
        'correo-invalido',
        'usuario@',
        '@example.com'
    ]) {
        assert.equal(
            validateRegistration({
                ...USER,
                correo
            }).valid,
            false
        );
    }
});

test('Rechaza contrasenas nuevas cortas', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            password: 'corta'
        }).valid,
        false
    );
});

test('Rechaza contrasenas demasiado grandes', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            password: 'a'.repeat(1025)
        }).valid,
        false
    );
});

test('Conserva espacios de la contrasena', () => {
    const password = ' Contrasena de prueba ';

    const result = validateRegistration({
        ...USER,
        password
    });

    assert.equal(result.valid, true);
    assert.equal(result.data.password, password);
});

test('Admite caracteres Unicode', () => {
    const result = validateRegistration({
        ...USER,
        nombre: 'María Hernández',
        password: 'Contraseña-Árbol-México'
    });

    assert.equal(result.valid, true);
});

test('Rechaza asignacion de privilegios', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            rol: 'admin'
        }).valid,
        false
    );
});

test('Rechaza campos desconocidos', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            campoExtra: true
        }).valid,
        false
    );
});

test('Rechaza cuerpos invalidos', () => {
    for (const body of [
        null,
        undefined,
        [],
        'texto',
        123
    ]) {
        assert.equal(
            validateRegistration(body).valid,
            false
        );
    }
});

test('Rechaza tipos incorrectos en campos', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            correo: {},
            password: 123
        }).valid,
        false
    );
});

test('Acepta datos validos de login', () => {
    assert.equal(
        validateLogin({
            correo: USER.correo,
            password: USER.password
        }).valid,
        true
    );
});

test('Permite validar contrasenas antiguas en login', () => {
    assert.equal(
        validateLogin({
            correo: USER.correo,
            password: 'antigua'
        }).valid,
        true
    );
});

test('Rechaza contrasenas vacias en login', () => {
    assert.equal(
        validateLogin({
            correo: USER.correo,
            password: ''
        }).valid,
        false
    );
});

test('Rechaza Unicode mal formado', () => {
    assert.equal(
        validateRegistration({
            ...USER,
            password: 'Contrasena-larga-\uD800'
        }).valid,
        false
    );
});
