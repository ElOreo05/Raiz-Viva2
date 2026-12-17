'use strict';
// Puerta temporal para una instancia aislada de demostración. No identifica personas.
const { randomBytes, createHash, timingSafeEqual } = require('node:crypto');

const COOKIE = '__Host-raizviva-demo';
const ACCESS = '/acceso-docentes';
const EXIT = '/salir-demo';
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 30; // global por proceso; limita también clientes con IP rotatoria
const MAX_SESSIONS = 24;
const SESSION_MS = 60 * 60 * 1000;
const hash = value => createHash('sha256').update(value, 'utf8').digest('hex');

function obtenerCookie(header) {
    if (typeof header !== 'string') return '';
    const values = header.split(';').map(p => p.trim()).filter(p => p.startsWith(COOKIE + '='));
    if (values.length !== 1) return '';
    const token = values[0].slice(COOKIE.length + 1);
    return /^[a-f0-9]{64}$/.test(token) ? token : '';
}
function cookie(token, segundos) {
    return COOKIE + '=' + token + '; Path=/; Max-Age=' + segundos +
        '; Secure; HttpOnly; SameSite=Strict';
}
function pagina(texto = '') {
    return '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Raíz Viva | Docentes</title>' +
        '<body><main><h1>Raíz Viva — Demostración docente</h1><p>Ingresa el código temporal entregado por el equipo. No necesitas proporcionar tu correo.</p>' +
        '<form method="post" action="' + ACCESS + '"><label for="codigo">Código de invitación</label> <input id="codigo" name="codigo" type="password" required maxlength="64" autocomplete="off" spellcheck="false"> <button type="submit">Entrar</button></form>' +
        (texto ? '<p role="alert">' + texto + '</p>' : '') + '</main></body></html>';
}

function crearPuertaDocentes({ origen, hashes, vence, parseForm, ahora = Date.now }) {
    const origin = new URL(origen);
    if (origin.protocol !== 'https:' || origin.origin !== origen || origin.port) throw new Error('Origen HTTPS de demo inválido.');
    if (typeof hashes !== 'string') throw new Error('Faltan hashes de invitación.');
    const lista = hashes.split(',').map(s => s.trim());
    if (!lista.length || lista.length > MAX_SESSIONS || lista.some(s => !/^[a-f0-9]{64}$/.test(s)) || new Set(lista).size !== lista.length) {
        throw new Error('Hashes de invitación inválidos.');
    }
    const expiry = Date.parse(vence);
    if (!Number.isFinite(expiry) || expiry <= ahora() || expiry > ahora() + 12 * 60 * 60 * 1000) throw new Error('Vencimiento de demo inválido (máximo 12 horas).');
    if (typeof parseForm !== 'function') throw new Error('Falta parser del formulario.');
    const disponibles = new Set(lista);
    const sesiones = new Map();
    let ventana = Math.floor(ahora() / WINDOW_MS);
    let intentos = 0;

    const obtenerSesion = (req, ts) => {
        const token = obtenerCookie(req.headers.cookie);
        const clave = token ? hash(token) : '';
        const exp = sesiones.get(clave);
        if (!exp || exp <= ts) {
            sesiones.delete(clave);
            return '';
        }
        return clave;
    };
    const set = (res, key, value) => res.set(key, value);
    function permitirOrigen(req) {
        return req.get('Origin') === origen;
    }
    function api(req) {
        return req.path === '/api' || req.path.startsWith('/api/');
    }
    function rechazo(req, res) {
        return api(req) || !['GET', 'HEAD'].includes(req.method)
            ? res.status(401).json({ error: 'Invitación de demostración requerida.' })
            : res.redirect(303, ACCESS);
    }

    return function puertaDocentes(req, res, next) {
        // El servidor debe confiar únicamente en su proxy local y estar ligado a loopback.
        if (!req.secure || req.get('host') !== origin.host) return res.status(403).send('HTTPS de demostración requerido.');
        set(res, 'Cache-Control', 'private, no-store');
        set(res, 'Referrer-Policy', 'no-referrer');
        const ts = ahora();
        if (ts >= expiry) {
            sesiones.clear();
            disponibles.clear();
            return res.status(403).send('La demostración ha finalizado.');
        }
        for (const [key, exp] of sesiones) if (exp <= ts) sesiones.delete(key);
        const sesion = obtenerSesion(req, ts);

        if (req.path === ACCESS) {
            set(res, 'Content-Security-Policy', "default-src 'none'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
            if (['GET', 'HEAD'].includes(req.method)) {
                if (sesion) return res.redirect(303, '/');
                return res.status(200).type('html').send(pagina());
            }
            if (req.method !== 'POST') return res.sendStatus(405);
            if (!permitirOrigen(req) || !req.is('application/x-www-form-urlencoded')) return res.sendStatus(403);
            if (sesion) return res.redirect(303, '/');
            const actual = Math.floor(ts / WINDOW_MS);
            if (actual !== ventana) { ventana = actual; intentos = 0; }
            if (++intentos > MAX_ATTEMPTS) {
                set(res, 'Retry-After', String(Math.max(1, Math.ceil(((actual + 1) * WINDOW_MS - ts) / 1000))));
                return res.status(429).type('html').send(pagina('Demasiados intentos. Inténtalo nuevamente en un minuto.'));
            }
            return parseForm(req, res, err => {
                if (err) return res.status(400).type('html').send(pagina('Solicitud inválida.'));
                const current = ahora();
                if (current >= expiry) return res.status(403).send('La demostración ha finalizado.');
                const codigo = req.body?.codigo;
                const candidato = typeof codigo === 'string' && /^[A-Za-z0-9_-]{22}$/.test(codigo) ? hash(codigo) : hash('');
                let elegido = '';
                for (const habilitado of disponibles) {
                    if (timingSafeEqual(Buffer.from(candidato, 'hex'), Buffer.from(habilitado, 'hex'))) elegido = habilitado;
                }
                if (!elegido) return res.status(401).type('html').send(pagina('Código inválido o ya utilizado.'));
                if (sesiones.size >= MAX_SESSIONS) return res.status(429).send('Demo temporalmente ocupada.');
                // Códigos de un uso durante este proceso. El reinicio vacía también las sesiones.
                disponibles.delete(elegido);
                const token = randomBytes(32).toString('hex');
                const exp = Math.min(expiry, current + SESSION_MS);
                sesiones.set(hash(token), exp);
                set(res, 'Set-Cookie', cookie(token, Math.floor((exp - current) / 1000)));
                return res.redirect(303, '/');
            });
        }
        if (req.path === EXIT) {
            if (req.method !== 'POST') return res.sendStatus(405);
            if (!permitirOrigen(req)) return res.sendStatus(403);
            if (sesion) sesiones.delete(sesion);
            set(res, 'Set-Cookie', [cookie('', 0), '__Host-raizviva.sid=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax']);
            return res.redirect(303, ACCESS);
        }
        if (!sesion) return rechazo(req, res);
        // Ninguna acción de administración/edición general se habilita para la demo.
        if (!['GET', 'HEAD', 'OPTIONS', 'POST'].includes(req.method)) return res.sendStatus(403);
        if (req.method === 'POST') {
            if (!permitirOrigen(req)) return res.sendStatus(403);
            const rutas = new Set(['/api/usuarios', '/api/login', '/api/logout', '/api/vivian', '/api/publicaciones', '/api/eventos', '/api/productos']);
            if (!rutas.has(req.path) && !/^\/api\/(publicaciones|eventos|productos)\/[a-f0-9]{24}\/comentarios$/i.test(req.path)) return res.sendStatus(403);
        }
        return next();
    };
}

module.exports = { crearPuertaDocentes };
