const express = require('express');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const crypto = require('node:crypto');
const { cargarEntorno } = require('./src/config/env');
const config = cargarEntorno();
// Esta rama es exclusiva para la instancia aislada de docentes.
if (config.NODE_ENV !== 'demo') throw new Error('Esta rama requiere NODE_ENV=demo.');
const { crearPuertaDocentes } = require('./src/middlewares/demo-invitacion.middleware');
const Usuario = require('./src/models/user.model');
const authRoutes = require('./src/routes/auth.routes');
const { crearMiddlewareSesion } = require('./src/middlewares/session.middleware');
const { requiereAutenticacion, requiereRol } = require('./src/middlewares/auth.middleware');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');

const app = express();

// Basic security configuration
app.disable('x-powered-by');
app.locals.secureCookies = config.SECURE_COOKIES;
if (config.DEMO_HTTPS) app.set('trust proxy', 'loopback');

// Only accept the configured HTTPS host via the local trusted proxy.
app.use((req, res, next) => {
  if (config.DEMO_HTTPS && (!req.secure || req.get('host') !== new URL(config.APP_ORIGIN).host)) {
    return res.status(403).send('Acceso HTTPS requerido.');
  }
  next();
});

// Request processing
// CSP pendiente de revisar con los HTML completos.
app.use(helmet({ contentSecurityPolicy: false, strictTransportSecurity: config.DEMO_HTTPS ? { maxAge: 86400, includeSubDomains: false, preload: false } : false }));
// La invitación es obligatoria antes de toda ruta, incluso archivos estáticos.
app.use(crearPuertaDocentes({
  origen: config.APP_ORIGIN,
  hashes: config.DEMO_INVITACION_HASHES,
  vence: config.DEMO_INVITACION_VENCE,
  parseForm: express.urlencoded({ extended: false, limit: '1kb', parameterLimit: 2 })
}));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const origen = config.APP_ORIGIN;
  if (req.get('Origin') !== origen || (req.method !== 'DELETE' && !req.is('application/json'))) {
    return res.status(403).json({ error: 'Origen o formato no autorizado.' });
  }
  next();
});
app.use(express.json({ limit: '5mb' }));
// Solo cuentas ficticias en la base de demostración.
app.use((req, res, next) => {
  if (req.method === 'POST' && ['/api/usuarios', '/api/login'].includes(req.path)) {
    const correo = req.body?.correo;
    if (typeof correo !== 'string' || !/^[a-z0-9][a-z0-9._+-]{0,63}@example\.test$/i.test(correo.trim())) {
      return res.status(400).json({ error: 'Usa una cuenta ficticia con terminación @example.test, nunca tu correo personal.' });
    }
  }
  next();
});

// Public directory configuration
const PUBLIC_DIR = path.join(__dirname, 'public');

// Serve public resources only
app.use(express.static(PUBLIC_DIR, {
  dotfiles: 'deny',
  index: 'index.html',
  redirect: false
}));

// Runtime storage configuration
const STORAGE_DIR = config.STORAGE_DIR;
const UPLOAD_DIR = path.join(STORAGE_DIR, 'uploads');

// Create runtime directories
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Allowed upload filenames
const UPLOAD_FILENAME_PATTERN =
  /^\d+-(pub|prod|ev|img)-\d+\.(jpg|jpeg|png|webp|gif)$/i;
// Upload security limits
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const ALLOWED_IMAGE_PREFIXES = new Set([
  'img',
  'pub',
  'prod',
  'ev'
]);
// Validate upload filename
function isValidUploadFilename(filename) {
  return typeof filename === 'string' &&
    UPLOAD_FILENAME_PATTERN.test(filename);
}
// Serve uploaded images through a controlled route
app.get('/img/uploads/:filename', (req, res) => {
  const { filename } = req.params;

  if (!isValidUploadFilename(filename)) {
    return res.sendStatus(404);
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.sendFile(filename, {
    root: UPLOAD_DIR,
    dotfiles: 'deny'
  }, (err) => {
    if (err && !res.headersSent) {
      res.sendStatus(404);
    }
  });
});

// Validate and store an uploaded JPEG image
function guardarImagenBase64(dataUrl, prefijo = 'img') {
  if (dataUrl === undefined || dataUrl === null || dataUrl === '') {
    return '';
  }

  if (typeof dataUrl !== 'string') {
    throw new Error('Formato de imagen no válido.');
  }

  if (!ALLOWED_IMAGE_PREFIXES.has(prefijo)) {
    throw new Error('Prefijo de imagen no permitido.');
  }

  const match = dataUrl.match(
    /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/
  );

  if (!match) {
    throw new Error('Solo se permiten imágenes JPEG.');
  }

  const buffer = Buffer.from(match[1], 'base64');

  if (buffer.length > MAX_IMAGE_SIZE) {
    throw new Error('La imagen supera el tamaño permitido.');
  }

  // Verify basic JPEG signature
  if (
    buffer.length < 5 ||
    buffer[0] !== 0xFF ||
    buffer[1] !== 0xD8 ||
    buffer[2] !== 0xFF ||
    buffer[buffer.length - 2] !== 0xFF ||
    buffer[buffer.length - 1] !== 0xD9
  ) {
    throw new Error('El archivo no parece ser una imagen JPEG.');
  }

  // Generate a server-controlled filename
  const identificador = crypto.randomInt(0, 1000000000000);

  const nombreArchivo =
    `${Date.now()}-${prefijo}-${identificador}.jpg`;

  const rutaCompleta = path.join(
    UPLOAD_DIR,
    nombreArchivo
  );

  // Prevent accidental file overwriting
  fs.writeFileSync(rutaCompleta, buffer, {
    flag: 'wx',
    mode: 0o600
  });

  return `img/uploads/${nombreArchivo}`;
}

// Safely remove a locally stored image
function eliminarArchivoLocal(rutaRelativa) {
  if (typeof rutaRelativa !== 'string') {
    return;
  }

  const prefijoRuta = 'img/uploads/';

  if (!rutaRelativa.startsWith(prefijoRuta)) {
    return;
  }

  const nombreArchivo = rutaRelativa.slice(
    prefijoRuta.length
  );

  if (!isValidUploadFilename(nombreArchivo)) {
    return;
  }

  const rutaCompleta = path.join(
    UPLOAD_DIR,
    nombreArchivo
  );

  try {
    const stats = fs.lstatSync(rutaCompleta);

    if (!stats.isFile() || stats.isSymbolicLink()) {
      return;
    }

    fs.unlinkSync(rutaCompleta);

  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(
        'No se pudo eliminar la imagen local:',
        error.code
      );
    }
  }
}

// Modelos vinculados a las 4 colecciones
const Publicacion = mongoose.model('Publicacion', new mongoose.Schema({}, { strict: false }), 'publicaciones');
const Evento = mongoose.model('Evento', new mongoose.Schema({}, { strict: false }), 'eventos');
const Producto = mongoose.model('Producto', new mongoose.Schema({}, { strict: false }), 'productos');

// Moderacion neuronal

const MODERACION_API_URL = config.MODERACION_API_URL || 'http://127.0.0.1:8000/moderar';
const MODERACION_TIMEOUT_MS = Number(config.MODERACION_TIMEOUT_MS || 10000);

async function verificarComentarioConIA(texto) {
  const resMod = await fetch(MODERACION_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto }),
    redirect: 'error',
    signal: AbortSignal.timeout(MODERACION_TIMEOUT_MS)
  });

  if (!resMod.ok) {
    throw new Error('El servicio de moderación no respondió correctamente.');
  }

  return await resMod.json();
}

async function agregarComentarioAModelo(Modelo, req, res) {
  try {
    const { texto } = req.body;
    const textoLimpio = typeof texto === 'string' ? texto.trim() : '';

    if (!textoLimpio || textoLimpio.length > 240) {
      return res.status(400).json({ error: 'Escribe un comentario antes de enviarlo.' });
    }

    const usuarioDoc = await Usuario.findById(req.usuario.id);
    if (!usuarioDoc) {
      return res.status(401).json({ error: 'Usuario no válido. Inicia sesión nuevamente.' });
    }

    const ahora = Date.now();
    const hastaMs = usuarioDoc.bloqueado_comentar_hasta
      ? new Date(usuarioDoc.bloqueado_comentar_hasta).getTime()
      : 0;

    if (hastaMs > ahora) {
      const minutosRestantes = Math.max(1, Math.ceil((hastaMs - ahora) / 60000));
      return res.status(429).json({
        error: `Comentario ofensivo: puedes volver a comentar dentro de ${minutosRestantes} minuto(s) por lenguaje inapropiado.`,
        bloqueadoHasta: new Date(hastaMs).toISOString(),
        minutosRestantes
      });
    }

    const docActual = await Modelo.findById(req.params.id);
    if (!docActual) {
      return res.status(404).json({ error: 'Elemento no encontrado.' });
    }

    // Evaluar comentario con la red neuronal antes de guardar en MongoDB
    let evaluacionIA;
    try {
      evaluacionIA = await verificarComentarioConIA(textoLimpio);
    } catch (errMod) {
      console.error('Error al consultar API de moderación:', errMod.message);
      return res.status(503).json({
        error: 'No se pudo verificar el comentario con la IA de moderación. Intenta más tarde.'
      });
    }

    if (evaluacionIA?.version !== 2 ||
      !['permitir', 'revisar'].includes(evaluacionIA.decision) ||
      evaluacionIA.aprobado !== (evaluacionIA.decision === 'permitir') ||
      !Number.isFinite(evaluacionIA.probabilidad_ofensivo) ||
      evaluacionIA.probabilidad_ofensivo < 0 || evaluacionIA.probabilidad_ofensivo > 100) {
      return res.status(503).json({ error: 'Respuesta de moderación inválida.' });
    }
    if (evaluacionIA.decision === 'revisar') {
      return res.status(422).json({
        error: 'El comentario requiere revisión y no se ha publicado. Tu cuenta no ha sido bloqueada.',
        moderacion: { decision: 'revisar', aprobado: false }
      });
    }

    const nuevoComentario = {
      autor: usuarioDoc.nombre,
      texto: textoLimpio,
      fecha: new Date()
    };

    const actualizado = await Modelo.findByIdAndUpdate(
      req.params.id,
      { $push: { comentarios: nuevoComentario } },
      { new: true }
    );

    if (!actualizado) return res.status(404).json({ error: 'Elemento no encontrado.' });

    return res.status(201).json({
      comentario: nuevoComentario,
      moderacion: {
        aprobado: true,
        probabilidad_ofensivo: evaluacionIA.probabilidad_ofensivo
      },
      documento: actualizado
    });
  } catch (err) {
    console.error('Error al guardar comentario:', err);
    return res.status(500).json({ error: 'Error al guardar comentario.' });
  }
}

let middlewareSesion;
app.use('/api', (req, res, next) => middlewareSesion(req, res, next));
app.use('/api', authRoutes);

// Rutas GET
app.get('/api/publicaciones', async (req, res) => {
  try {
    res.json(await Publicacion.find());
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener publicaciones.' });
  }
});

app.get('/api/eventos', async (req, res) => {
  try {
    res.json(await Evento.find());
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener eventos.' });
  }
});

app.get('/api/productos', async (req, res) => {
  try {
    res.json(await Producto.find());
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener productos.' });
  }
});

app.get('/api/vendedores', async (req, res) => {
  try {
    res.json(await Usuario.find({ rol: 'vendedor', activo: true }).select('_id nombre rol'));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener vendedores.' });
  }
});

// Rutas POST

app.post('/api/publicaciones', requiereAutenticacion, async (req, res) => {
  try {
    const { titulo, categoria, comunidad, autor_nombre, contenido, imagen, comentarios } = req.body;
    if (!titulo || !contenido) {
      return res.status(400).json({ error: 'Faltan título o contenido de la publicación.' });
    }

    const rutaImagen = guardarImagenBase64(imagen, 'pub');

    const doc = await Publicacion.create({
      titulo,
      categoria: categoria || 'General',
      comunidad: comunidad || '',
      autor_nombre: req.usuario.nombre,
      contenido,
      imagen: rutaImagen,
      fecha_publicacion: new Date(),
      comentarios: [],
      propietario_id: req.usuario.id
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/publicaciones:', err);
    res.status(500).json({ error: 'Error al guardar publicación.' });
  }
});

// Agregar comentario moderado por red neuronal
app.post('/api/publicaciones/:id/comentarios', requiereAutenticacion, (req, res) => agregarComentarioAModelo(Publicacion, req, res));
app.post('/api/eventos/:id/comentarios', requiereAutenticacion, (req, res) => agregarComentarioAModelo(Evento, req, res));
app.post('/api/productos/:id/comentarios', requiereAutenticacion, (req, res) => agregarComentarioAModelo(Producto, req, res));

// Crear producto
app.post('/api/productos', requiereAutenticacion, requiereRol('vendedor', 'admin'), async (req, res) => {
  try {
    const { vendedor_nombre, nombre, descripcion, precio, disponible, imagen, comentarios } = req.body;
    if (!nombre) {
      return res.status(400).json({ error: 'Falta el nombre del producto.' });
    }

    const rutaImagen = guardarImagenBase64(imagen, 'prod');

    const doc = await Producto.create({
      vendedor_nombre: req.usuario.nombre,
      nombre,
      descripcion: descripcion || '',
      precio: Number(precio) || 0,
      disponible: disponible !== false,
      imagen: rutaImagen,
      comentarios: [],
      propietario_id: req.usuario.id
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/productos:', err);
    res.status(500).json({ error: 'Error al guardar producto.' });
  }
});

// Crear evento
app.post('/api/eventos', requiereAutenticacion, async (req, res) => {
  try {
    const { titulo, comunidad, tipo_evento, descripcion, fecha_evento, horario_texto, es_gratuito, imagen, ubicacion_maps, comentarios } = req.body;
    if (!titulo) {
      return res.status(400).json({ error: 'Falta el título del evento.' });
    }

    const rutaImagen = guardarImagenBase64(imagen, 'ev');

    const doc = await Evento.create({
      titulo,
      comunidad: comunidad || '',
      tipo_evento: tipo_evento || 'Evento Cultural',
      descripcion: descripcion || '',
      fecha_evento: fecha_evento ? new Date(fecha_evento) : new Date(),
      horario_texto: horario_texto || '',
      es_gratuito: Boolean(es_gratuito),
      imagen: rutaImagen,
      ubicacion_maps: ubicacion_maps || {},
      comentarios: [],
      propietario_id: req.usuario.id
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/eventos:', err);
    res.status(500).json({ error: 'Error al guardar evento.' });
  }
});

// Ruta PUT

app.put('/api/publicaciones/:id', requiereAutenticacion, requiereRol('admin'), async (req, res) => {
  try {
    const actual = await Publicacion.findById(req.params.id);
    if (!actual) return res.status(404).json({ error: 'Publicación no encontrada.' });

    const { titulo, categoria, comunidad, autor_nombre, contenido, imagen } = req.body;
    const imagenAnterior = actual.imagen || '';
    let rutaImagen = imagenAnterior;

    if (
      typeof imagen === 'string' &&
      imagen.startsWith('data:image/')
    ) {
      rutaImagen = guardarImagenBase64(imagen, 'pub');
    }

    const actualizado = await Publicacion.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          titulo: titulo ?? actual.titulo,
          categoria: categoria ?? actual.categoria,
          comunidad: comunidad ?? actual.comunidad,
          autor_nombre: autor_nombre ?? actual.autor_nombre,
          contenido: contenido ?? actual.contenido,
          imagen: rutaImagen
        }
      },
      { new: true }
    );

    if (!actualizado) {
      return res.status(404).json({
        error: 'Publicación no encontrada.'
      });
    }

    // Remove the previous image only after a successful update
    if (rutaImagen !== imagenAnterior) {
      eliminarArchivoLocal(imagenAnterior);
    }

    res.json({ documento: actualizado });

  } catch (err) {
    console.error('Error en PUT /api/publicaciones:', err);
    res.status(500).json({ error: 'Error al actualizar publicación.' });
  }
});

app.put('/api/productos/:id', requiereAutenticacion, requiereRol('admin'), async (req, res) => {
  try {
    const actual = await Producto.findById(req.params.id);
    if (!actual) return res.status(404).json({ error: 'Producto no encontrado.' });

    const { vendedor_nombre, nombre, descripcion, precio, disponible, imagen } = req.body;
    const imagenAnterior = actual.imagen || '';
    let rutaImagen = imagenAnterior;
    if (typeof imagen === 'string' && imagen.startsWith('data:image/')) {
      rutaImagen = guardarImagenBase64(imagen, 'prod');
    }

    const actualizado = await Producto.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          vendedor_nombre: vendedor_nombre ?? actual.vendedor_nombre,
          nombre: nombre ?? actual.nombre,
          descripcion: descripcion ?? actual.descripcion,
          precio: precio !== undefined ? Number(precio) : actual.precio,
          disponible: disponible !== undefined ? disponible !== false : actual.disponible,
          imagen: rutaImagen
        }
      },
      { new: true }
    );

    if (!actualizado) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    if (rutaImagen !== imagenAnterior) {
      eliminarArchivoLocal(imagenAnterior);
    }

    res.json({ documento: actualizado });
  } catch (err) {
    console.error('Error en PUT /api/productos:', err);
    res.status(500).json({ error: 'Error al actualizar producto.' });
  }
});

app.put('/api/eventos/:id', requiereAutenticacion, requiereRol('admin'), async (req, res) => {
  try {
    const actual = await Evento.findById(req.params.id);
    if (!actual) return res.status(404).json({ error: 'Evento no encontrado.' });

    const { titulo, comunidad, tipo_evento, descripcion, fecha_evento, horario_texto, es_gratuito, imagen } = req.body;
    const imagenAnterior = actual.imagen || '';
    let rutaImagen = imagenAnterior;
    if (typeof imagen === 'string' && imagen.startsWith('data:image/')) {
      rutaImagen = guardarImagenBase64(imagen, 'ev');
    }

    const actualizado = await Evento.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          titulo: titulo ?? actual.titulo,
          comunidad: comunidad ?? actual.comunidad,
          tipo_evento: tipo_evento ?? actual.tipo_evento,
          descripcion: descripcion ?? actual.descripcion,
          fecha_evento: fecha_evento ? new Date(fecha_evento) : actual.fecha_evento,
          horario_texto: horario_texto ?? actual.horario_texto,
          es_gratuito: es_gratuito !== undefined ? Boolean(es_gratuito) : actual.es_gratuito,
          imagen: rutaImagen
        }
      },
      { new: true }
    );

    if (!actualizado) {
      return res.status(404).json({ error: 'Evento no encontrado.' });
    }

    if (rutaImagen !== imagenAnterior) {
      eliminarArchivoLocal(imagenAnterior);
    }

    res.json({ documento: actualizado });
  } catch (err) {
    console.error('Error en PUT /api/eventos:', err);
    res.status(500).json({ error: 'Error al actualizar evento.' });
  }
});

// Eliminar

app.delete('/api/publicaciones/:id', requiereAutenticacion, requiereRol('admin'), async (req, res) => {
  try {
    const eliminado = await Publicacion.findByIdAndDelete(req.params.id);
    if (!eliminado) return res.status(404).json({ error: 'Publicación no encontrada.' });
    eliminarArchivoLocal(eliminado.imagen);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /api/publicaciones:', err);
    res.status(500).json({ error: 'Error al eliminar publicación.' });
  }
});

app.delete('/api/productos/:id', requiereAutenticacion, requiereRol('admin'), async (req, res) => {
  try {
    const eliminado = await Producto.findByIdAndDelete(req.params.id);
    if (!eliminado) return res.status(404).json({ error: 'Producto no encontrado.' });
    eliminarArchivoLocal(eliminado.imagen);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /api/productos:', err);
    res.status(500).json({ error: 'Error al eliminar producto.' });
  }
});

app.delete('/api/eventos/:id', requiereAutenticacion, requiereRol('admin'), async (req, res) => {
  try {
    const eliminado = await Evento.findByIdAndDelete(req.params.id);
    if (!eliminado) return res.status(404).json({ error: 'Evento no encontrado.' });
    eliminarArchivoLocal(eliminado.imagen);
    res.json({ ok: true });
  } catch (err) {
    console.error('Error en DELETE /api/eventos:', err);
    res.status(500).json({ error: 'Error al eliminar evento.' });
  }
});

// ==================== PROXY HACIA VIVIAN (CLOUDFLARE ACCESS) ====================

const OLLAMA_API_URL = config.OLLAMA_API_URL;

const CF_ACCESS_CLIENT_ID = config.CF_ACCESS_CLIENT_ID;
const CF_ACCESS_CLIENT_SECRET = config.CF_ACCESS_CLIENT_SECRET;

const OLLAMA_TIMEOUT_MS = Number(
  config.OLLAMA_TIMEOUT_MS || 120000
);

const vivianLocal =
  OLLAMA_API_URL ===
  'http://127.0.0.1:11434/api/generate';

const vivianRemota =
  OLLAMA_API_URL ===
  'https://ollama.amkiwi.com/api/generate';

const vivianDisponible =
  vivianLocal ||
  (
    vivianRemota &&
    Boolean(
      CF_ACCESS_CLIENT_ID &&
      CF_ACCESS_CLIENT_SECRET
    )
  );

const vivianHeaders = {
  'Content-Type': 'application/json'
};

if (vivianRemota && vivianDisponible) {
  vivianHeaders['CF-Access-Client-Id'] =
    CF_ACCESS_CLIENT_ID;

  vivianHeaders['CF-Access-Client-Secret'] =
    CF_ACCESS_CLIENT_SECRET;
}

// Endpoint de Vivian
app.post('/api/vivian', rateLimit({ windowMs: 60000, limit: 4 }), async (req, res) => {
  if (!vivianDisponible) return res.status(503).json({ error: 'Vivian no configurada.' });
  if (typeof req.body?.prompt !== 'string' || !req.body.prompt.trim() || req.body.prompt.length > 2000) return res.status(400).json({ error: 'Solicitud inválida.' });
  try {
    const response = await fetch(OLLAMA_API_URL, {
      method: 'POST',

      headers: vivianHeaders,

      body: JSON.stringify({
        model: 'Vivian',
        prompt: req.body.prompt,
        options: { temperature: 0.2, num_predict: 150, num_ctx: 1024 },
        stream: false
      }),

      redirect: 'error',

      signal: AbortSignal.timeout(OLLAMA_TIMEOUT_MS)
    });

    if (!response.ok) {
      console.error(
        '[Vivian] Error HTTP:',
        response.status
      );

      return res.status(502).json({
        error: 'Vivian no pudo procesar la solicitud.'
      });
    }

    const data = await response.json();

    return res.json(data);

  } catch (err) {

    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      console.error('[Vivian] Tiempo de espera agotado.');

      return res.status(504).json({
        error: 'Vivian tardo demasiado en responder.'
      });
    }

    console.error('[Vivian] Error de conexion:', err.name);

    return res.status(502).json({
      error: 'No se pudo conectar con Vivian.'
    });
  }
});

async function iniciar() {
  await mongoose.connect(config.MONGODB_URI, { dbName: config.MONGODB_DB_NAME, autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 10000 });
  const db = mongoose.connection.db;
  const estado = await db.command({ connectionStatus: 1 });
  const roles = estado.authInfo.authenticatedUserRoles;
  if (config.MONGODB_DB_NAME !== 'raizviva_demo' || db.databaseName !== 'raizviva_demo' || roles.length !== 1 || roles[0].role !== 'readWrite' || roles[0].db !== 'raizviva_demo') throw new Error('Permisos de demostración incorrectos.');
  await Usuario.collection.createIndex({ correo: 1 }, { unique: true });
  await db.collection('sessions').createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  middlewareSesion = crearMiddlewareSesion(config, mongoose.connection.getClient());
  app.listen(config.PORT, config.HOST, () => console.log(`Servidor listo en http://${config.HOST}:${config.PORT}`));
}
iniciar().catch(async error => {
  console.error('Arranque rechazado:', error.name);
  await mongoose.disconnect();
  process.exitCode = 1;
});
