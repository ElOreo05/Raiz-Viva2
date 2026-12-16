const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('node:crypto');
require('dotenv').config();

// Required environment variables
const REQUIRED_ENV = [
  'MONGODB_URI',
  'OLLAMA_API_URL'
];

const missingEnv = REQUIRED_ENV.filter(
  name => !process.env[name]?.trim()
);

if (missingEnv.length > 0) {
  console.error(
    'Missing environment variables:',
    missingEnv.join(', ')
  );

  process.exit(1);
}

const app = express();

// Basic security configuration
app.disable('x-powered-by');

// Request processing
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Public directory configuration
const PUBLIC_DIR = path.join(__dirname, 'public');

// Serve public resources only
app.use(express.static(PUBLIC_DIR, {
  dotfiles: 'deny',
  index: 'index.html',
  redirect: false
}));

// Runtime storage configuration
const STORAGE_DIR = path.join(__dirname, 'storage');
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

// Conexión a MongoDB Atlas
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('Conectado a MongoDB Atlas: raices_culturales'))
  .catch(err => console.error('Error al conectar a MongoDB:', err));

// Modelos vinculados a las 4 colecciones
const Publicacion = mongoose.model('Publicacion', new mongoose.Schema({}, { strict: false }), 'publicaciones');
const Evento = mongoose.model('Evento', new mongoose.Schema({}, { strict: false }), 'eventos');
const Producto = mongoose.model('Producto', new mongoose.Schema({}, { strict: false }), 'productos');
const Usuario = mongoose.model('Usuario', new mongoose.Schema({}, { strict: false }), 'usuarios');

// Moderacion neuronal

const MODERACION_API_URL = process.env.MODERACION_API_URL || 'http://127.0.0.1:8000/moderar';
const MODERACION_TIMEOUT_MS = Number(process.env.MODERACION_TIMEOUT_MS || 10000);
const MINUTOS_BLOQUEO_COMENTARIO = Number(process.env.MINUTOS_BLOQUEO_COMENTARIO || 10);

async function verificarComentarioConIA(texto) {
  const resMod = await fetch(MODERACION_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ texto }),
    signal: AbortSignal.timeout(MODERACION_TIMEOUT_MS)
  });

  if (!resMod.ok) {
    throw new Error('El servicio de moderación no respondió correctamente.');
  }

  return await resMod.json();
}

async function agregarComentarioAModelo(Modelo, req, res) {
  try {
    const { autor, correo, texto } = req.body;
    const textoLimpio = typeof texto === 'string' ? texto.trim() : '';
    const correoNormalizado = typeof correo === 'string' ? correo.trim().toLowerCase() : '';

    if (!textoLimpio) {
      return res.status(400).json({ error: 'Escribe un comentario antes de enviarlo.' });
    }

    if (!correoNormalizado) {
      return res.status(401).json({ error: 'Debes iniciar sesión para comentar.' });
    }

    const usuarioDoc = await Usuario.findOne({ correo: correoNormalizado });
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

    if (!evaluacionIA || evaluacionIA.aprobado === false) {
      const bloqueadoHasta = new Date(ahora + MINUTOS_BLOQUEO_COMENTARIO * 60 * 1000);

      await Usuario.updateOne(
        { _id: usuarioDoc._id },
        { $set: { bloqueado_comentar_hasta: bloqueadoHasta } }
      );

      return res.status(403).json({
        error: `Comentario ofensivo: puedes volver a comentar dentro de ${MINUTOS_BLOQUEO_COMENTARIO} minutos por lenguaje inapropiado.`,
        motivo: evaluacionIA?.motivo || 'Lenguaje inapropiado',
        bloqueadoHasta: bloqueadoHasta.toISOString(),
        minutosRestantes: MINUTOS_BLOQUEO_COMENTARIO
      });
    }

    const nuevoComentario = {
      autor: usuarioDoc.nombre || (typeof autor === 'string' && autor.trim()) || 'Comunidad Raíz Viva',
      texto: textoLimpio,
      fecha: new Date()
    };

    const actualizado = await Modelo.findByIdAndUpdate(
      req.params.id,
      { $push: { comentarios: nuevoComentario } },
      { new: true }
    );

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
    res.json(await Usuario.find({ rol: 'vendedor' }, { password: 0 }));
  } catch (err) {
    res.status(500).json({ error: 'Error al obtener vendedores.' });
  }
});

// Rutas POST

// Registrar usuario
app.post('/api/usuarios', async (req, res) => {
  try {
    const { nombre, correo, password, rol } = req.body;
    if (!nombre || !correo || !password) {
      return res.status(400).json({ error: 'Completa nombre, correo y contraseña.' });
    }

    const correoNormalizado = correo.trim().toLowerCase();
    const existente = await Usuario.findOne({ correo: correoNormalizado });

    if (existente) {
      if (existente.password !== password) {
        return res.status(401).json({ error: 'Ese correo ya está registrado con otra contraseña.' });
      }
      return res.json({
        usuario: {
          nombre: existente.nombre,
          correo: existente.correo,
          rol: existente.rol || 'usuario'
        }
      });
    }

    const nuevoUsuario = await Usuario.create({
      nombre: nombre.trim(),
      correo: correoNormalizado,
      password,
      rol: rol || 'usuario',
      fecha_registro: new Date()
    });

    res.status(201).json({
      usuario: {
        nombre: nuevoUsuario.nombre,
        correo: nuevoUsuario.correo,
        rol: nuevoUsuario.rol
      }
    });
  } catch (err) {
    console.error('Error en POST /api/usuarios:', err);
    res.status(500).json({ error: 'Error al registrar usuario en MongoDB.' });
  }
});

// Iniciar sesión verificando correo y password en usuarios
app.post('/api/login', async (req, res) => {
  try {
    const { correo, password } = req.body;
    if (!correo || !password) {
      return res.status(400).json({ error: 'Ingresa tu correo y contraseña.' });
    }

    const correoNormalizado = correo.trim().toLowerCase();
    const usuario = await Usuario.findOne({ correo: correoNormalizado });

    if (!usuario || usuario.password !== password) {
      return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
    }

    res.json({
      usuario: {
        nombre: usuario.nombre,
        correo: usuario.correo,
        rol: usuario.rol || 'usuario'
      }
    });
  } catch (err) {
    console.error('Error en POST /api/login:', err);
    res.status(500).json({ error: 'Error al iniciar sesión.' });
  }
});

// Crear publicación
app.post('/api/publicaciones', async (req, res) => {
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
      autor_nombre: autor_nombre || 'Usuario Raíz Viva',
      contenido,
      imagen: rutaImagen,
      fecha_publicacion: new Date(),
      comentarios: Array.isArray(comentarios) ? comentarios : []
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/publicaciones:', err);
    res.status(500).json({ error: 'Error al guardar publicación.' });
  }
});

// Agregar comentario moderado por red neuronal
app.post('/api/publicaciones/:id/comentarios', (req, res) => agregarComentarioAModelo(Publicacion, req, res));
app.post('/api/eventos/:id/comentarios', (req, res) => agregarComentarioAModelo(Evento, req, res));
app.post('/api/productos/:id/comentarios', (req, res) => agregarComentarioAModelo(Producto, req, res));

// Crear producto
app.post('/api/productos', async (req, res) => {
  try {
    const { vendedor_nombre, nombre, descripcion, precio, disponible, imagen, comentarios } = req.body;
    if (!nombre) {
      return res.status(400).json({ error: 'Falta el nombre del producto.' });
    }

    const rutaImagen = guardarImagenBase64(imagen, 'prod');

    const doc = await Producto.create({
      vendedor_nombre: vendedor_nombre || 'Taller Raíz Viva',
      nombre,
      descripcion: descripcion || '',
      precio: Number(precio) || 0,
      disponible: disponible !== false,
      imagen: rutaImagen,
      comentarios: Array.isArray(comentarios) ? comentarios : []
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/productos:', err);
    res.status(500).json({ error: 'Error al guardar producto.' });
  }
});

// Crear evento
app.post('/api/eventos', async (req, res) => {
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
      comentarios: Array.isArray(comentarios) ? comentarios : []
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/eventos:', err);
    res.status(500).json({ error: 'Error al guardar evento.' });
  }
});

// Ruta PUT

app.put('/api/publicaciones/:id', async (req, res) => {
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

app.put('/api/productos/:id', async (req, res) => {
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

app.put('/api/eventos/:id', async (req, res) => {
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

app.delete('/api/publicaciones/:id', async (req, res) => {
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

app.delete('/api/productos/:id', async (req, res) => {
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

app.delete('/api/eventos/:id', async (req, res) => {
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

const OLLAMA_API_URL = process.env.OLLAMA_API_URL;

const CF_ACCESS_CLIENT_ID = process.env.CF_ACCESS_CLIENT_ID;
const CF_ACCESS_CLIENT_SECRET = process.env.CF_ACCESS_CLIENT_SECRET;

const OLLAMA_TIMEOUT_MS = Number(
  process.env.OLLAMA_TIMEOUT_MS || 120000
);

// Validar configuracion de Vivian
if (
  !CF_ACCESS_CLIENT_ID?.trim() ||
  !CF_ACCESS_CLIENT_SECRET?.trim()
) {
  throw new Error('Faltan las credenciales de Cloudflare Access.');
}

if (
  !Number.isSafeInteger(OLLAMA_TIMEOUT_MS) ||
  OLLAMA_TIMEOUT_MS <= 0 ||
  OLLAMA_TIMEOUT_MS > 300000
) {
  throw new Error('OLLAMA_TIMEOUT_MS no es valido.');
}

// Verificar destino autorizado
const ollamaUrl = new URL(OLLAMA_API_URL);

if (
  ollamaUrl.origin !== 'https://ollama.amkiwi.com' ||
  ollamaUrl.pathname !== '/api/generate'
) {
  throw new Error('OLLAMA_API_URL no esta autorizada.');
}

// Endpoint de Vivian
app.post('/api/vivian', async (req, res) => {
  try {
    const response = await fetch(OLLAMA_API_URL, {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
        'CF-Access-Client-Id': CF_ACCESS_CLIENT_ID,
        'CF-Access-Client-Secret': CF_ACCESS_CLIENT_SECRET
      },

      body: JSON.stringify({
        ...req.body,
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

// Server configuration
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';

// Start HTTP server
app.listen(PORT, HOST, () => {
  console.log(`Servidor listo en: http://${HOST}:${PORT}`);
});