'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
    hashPassword,
    verifyPassword,
    needsRehash
} = require('../../src/services/password.service');

const PASSWORD = ['PruebaFicticia', 'RaizViva', '2026'].join('-');

test('Genera un hash Argon2id', async () => {
    const hash = await hashPassword(PASSWORD);

    assert.match(hash, /^\$argon2id\$/);
    assert.notEqual(hash, PASSWORD);
    assert.equal(hash.includes(PASSWORD), false);
});

test('Acepta una contrasena correcta', async () => {
    const hash = await hashPassword(PASSWORD);

    assert.equal(
        await verifyPassword(PASSWORD, hash),
        true
    );
});

test('Rechaza una contrasena incorrecta', async () => {
    const hash = await hashPassword(PASSWORD);

    assert.equal(
        await verifyPassword('Incorrecta', hash),
        false
    );
});

test('Genera un salt diferente en cada hash', async () => {
    const first = await hashPassword(PASSWORD);
    const second = await hashPassword(PASSWORD);

    assert.notEqual(first, second);
});

test('Rechaza contrasenas vacias', async () => {
    await assert.rejects(
        hashPassword(''),
        TypeError
    );
});

test('Rechaza tipos de datos invalidos', async () => {
    for (const value of [null, undefined, 123, {}, []]) {
        await assert.rejects(
            hashPassword(value),
            TypeError
        );
    }
});

test('Rechaza entradas demasiado grandes', async () => {
    await assert.rejects(
        hashPassword('a'.repeat(1025)),
        TypeError
    );
});

test('Rechaza hashes invalidos', async () => {
    for (const value of [null, '', 'hash-invalido']) {
        assert.equal(
            await verifyPassword(PASSWORD, value),
            false
        );
    }
});

test('Rechaza contrasenas almacenadas en texto plano', async () => {
    assert.equal(
        await verifyPassword(PASSWORD, PASSWORD),
        false
    );
});

test('Rechaza parametros criptograficos alterados', async () => {
    const hash = await hashPassword(PASSWORD);
    const modified = hash.replace(
        'm=19456',
        'm=999999999'
    );

    assert.equal(
        await verifyPassword(PASSWORD, modified),
        false
    );
});

test('Admite contrasenas Unicode', async () => {
    const password = 'Contraseña-Árbol-México-2026';
    const hash = await hashPassword(password);

    assert.equal(
        await verifyPassword(password, hash),
        true
    );
});

test('Identifica hashes de configuracion desconocida', async () => {
    const hash = await hashPassword(PASSWORD);

    assert.equal(needsRehash(hash), false);
    assert.equal(needsRehash('texto-plano'), true);
    assert.equal(needsRehash(null), true);
});

test('Rechaza una entrada invalida al verificar', async () => {
    const hash = await hashPassword(PASSWORD);

    assert.equal(await verifyPassword(null, hash), false);
    assert.equal(await verifyPassword('', hash), false);
});
