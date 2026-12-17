
'use strict';

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 160
        },

        correo: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            unique: true,
            maxlength: 254
        },

        passwordHash: {
            type: String,
            required: true,
            select: false,
            match: /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/
        },

        rol: {
            type: String,
            enum: ['usuario', 'vendedor', 'admin'],
            default: 'usuario',
            required: true
        },

        activo: {
            type: Boolean,
            default: true
        },

        fecha_registro: {
            type: Date,
            default: Date.now,
            immutable: true
        },

        ultimo_acceso: {
            type: Date,
            default: null
        },

        bloqueado_comentar_hasta: {
            type: Date,
            default: null
        }
    },
    {
        collection: 'usuarios',
        strict: 'throw',
        strictQuery: 'throw',
        autoIndex: false,
        autoCreate: false,
        versionKey: false,

        timestamps: {
            createdAt: false,
            updatedAt: 'fecha_actualizacion'
        },

        toJSON: {
            transform: function (doc, ret) {
                delete ret.passwordHash;
                delete ret.password;
                return ret;
            }
        },

        toObject: {
            transform: function (doc, ret) {
                delete ret.passwordHash;
                delete ret.password;
                return ret;
            }
        }
    }
);

module.exports = mongoose.model('Usuario', userSchema);
