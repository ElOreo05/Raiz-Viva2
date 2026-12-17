'use strict';

const {
    argon2,
    randomBytes,
    timingSafeEqual
} = require('node:crypto');

const { promisify } = require('node:util');

if (typeof argon2 !== 'function') {
    throw new Error('Argon2 no disponible en Node.js');
}

const deriveKey = promisify(argon2);

const CONFIG = Object.freeze({
    memory: 19456,
    passes: 2,
    parallelism: 1,
    saltLength: 16,
    tagLength: 32,
    maxPasswordBytes: 1024
});

const PREFIX = '$argon2id$v=19$m=19456,t=2,p=1$';

function isValidPassword(password) {
    return (
        typeof password === 'string' &&
        password.length > 0 &&
        Buffer.byteLength(password, 'utf8') <=
            CONFIG.maxPasswordBytes
    );
}

function encodeBase64(buffer) {
    return buffer.toString('base64').replace(/=+$/, '');
}

function parseHash(encoded) {
    if (
        typeof encoded !== 'string' ||
        encoded.length > 200 ||
        !encoded.startsWith(PREFIX)
    ) {
        return null;
    }

    const parts = encoded.slice(PREFIX.length).split('$');

    if (parts.length !== 2) {
        return null;
    }

    const [saltText, hashText] = parts;

    if (
        !/^[A-Za-z0-9+/]{22}$/.test(saltText) ||
        !/^[A-Za-z0-9+/]{43}$/.test(hashText)
    ) {
        return null;
    }

    const salt = Buffer.from(saltText, 'base64');
    const hash = Buffer.from(hashText, 'base64');

    if (
        salt.length !== CONFIG.saltLength ||
        hash.length !== CONFIG.tagLength ||
        encodeBase64(salt) !== saltText ||
        encodeBase64(hash) !== hashText
    ) {
        return null;
    }

    return { salt, hash };
}

async function calculateHash(password, salt) {
    return deriveKey('argon2id', {
        message: Buffer.from(password, 'utf8'),
        nonce: salt,
        memory: CONFIG.memory,
        passes: CONFIG.passes,
        parallelism: CONFIG.parallelism,
        tagLength: CONFIG.tagLength
    });
}

async function hashPassword(password) {
    if (!isValidPassword(password)) {
        throw new TypeError('Contrasena no valida');
    }

    const salt = randomBytes(CONFIG.saltLength);
    const hash = await calculateHash(password, salt);

    return PREFIX +
        encodeBase64(salt) + '$' +
        encodeBase64(hash);
}

async function verifyPassword(password, encoded) {
    if (!isValidPassword(password)) {
        return false;
    }

    const parsed = parseHash(encoded);

    if (!parsed) {
        return false;
    }

    const calculated = await calculateHash(
        password,
        parsed.salt
    );

    return timingSafeEqual(calculated, parsed.hash);
}

function needsRehash(encoded) {
    return parseHash(encoded) === null;
}

module.exports = {
    hashPassword,
    verifyPassword,
    needsRehash
};
