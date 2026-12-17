
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const Usuario = require('../../src/models/user.model');
const {
    hashPassword
} = require('../../src/services/password.service');

async function crearDatos() {
    return {
        nombre: 'Usuario de prueba',
        correo: 'prueba@example.com',
        passwordHash: await hashPassword(
            'PasswordDePrueba2026'
        )
    };
}

test('01 - Modelo de usuario válido', async () => {
    const usuario = new Usuario(await crearDatos());

    assert.equal(usuario.validateSync(), undefined);
});

test('02 - Rol predeterminado seguro', () => {
    const usuario = new Usuario();

    assert.equal(usuario.rol, 'usuario');
});

test('03 - Usuario activo por defecto', () => {
    const usuario = new Usuario();

    assert.equal(usuario.activo, true);
});

test('04 - Normalización del correo', () => {
    const usuario = new Usuario({
        correo: ' PRUEBA@EXAMPLE.COM '
    });

    assert.equal(
        usuario.correo,
        'prueba@example.com'
    );
});

test('05 - Rechazar campos desconocidos', () => {
    assert.throws(() => {
        new Usuario({
            campoDesconocido: true
        });
    });
});

test('06 - Rechazar contraseña en texto plano', () => {
    assert.throws(() => {
        new Usuario({
            password: 'Password123'
        });
    });
});

test('07 - Rechazar hash inválido', () => {
    const usuario = new Usuario({
        nombre: 'Usuario prueba',
        correo: 'prueba@example.com',
        passwordHash: 'texto-plano'
    });

    assert.ok(
        usuario.validateSync().errors.passwordHash
    );
});

test('08 - Rechazar roles desconocidos', async () => {
    const usuario = new Usuario({
        ...await crearDatos(),
        rol: 'superusuario'
    });

    assert.ok(usuario.validateSync().errors.rol);
});

test('09 - Ocultar hash en JSON', async () => {
    const usuario = new Usuario(await crearDatos());
    const json = usuario.toJSON();

    assert.equal(json.passwordHash, undefined);
});

test('10 - Ocultar hash en objetos', async () => {
    const usuario = new Usuario(await crearDatos());
    const objeto = usuario.toObject();

    assert.equal(objeto.passwordHash, undefined);
});

test('11 - Hash excluido de consultas normales', () => {
    assert.equal(
        Usuario.schema.path('passwordHash').options.select,
        false
    );
});

test('12 - Compatibilidad con moderación neuronal', () => {
    const fecha = new Date();

    const usuario = new Usuario({
        bloqueado_comentar_hasta: fecha
    });

    assert.equal(
        usuario.bloqueado_comentar_hasta.getTime(),
        fecha.getTime()
    );
});

test('13 - Sin bloqueo inicial de comentarios', () => {
    const usuario = new Usuario();

    assert.equal(
        usuario.bloqueado_comentar_hasta,
        null
    );
});

test('14 - Desactivar índices automáticos', () => {
    assert.equal(
        Usuario.schema.options.autoIndex,
        false
    );
});

test('15 - Desactivar creación automática', () => {
    assert.equal(
        Usuario.schema.options.autoCreate,
        false
    );
});
