const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Sirve toda la carpeta P1 (HTML, CSS, JS, img/ y Can/)
app.use(express.static(__dirname));

// Crea automáticamente la carpeta img/uploads si aún no existe
const UPLOAD_DIR = path.join(__dirname, 'img', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Convierte una cadena Base64 en archivo físico dentro de img/uploads/ y devuelve su ruta corta
function guardarImagenBase64(dataUrl, prefijo = 'img') {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  if (!dataUrl.startsWith('data:image/')) return dataUrl;

  const match = dataUrl.match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  if (!match) return '';

  const ext = match[1] === 'jpeg' ? 'jpg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  const nombreArchivo = `${Date.now()}-${prefijo}-${Math.round(Math.random() * 1e6)}.${ext}`;
  const rutaCompleta = path.join(UPLOAD_DIR, nombreArchivo);

  fs.writeFileSync(rutaCompleta, buffer);
  return `img/uploads/${nombreArchivo}`;
}

// Borra un archivo local en img/uploads/ si existe
function eliminarArchivoLocal(rutaRelativa) {
  if (!rutaRelativa || typeof rutaRelativa !== 'string') return;
  if (!rutaRelativa.startsWith('img/uploads/')) return;
  const rutaCompleta = path.join(__dirname, rutaRelativa);
  if (fs.existsSync(rutaCompleta)) {
    try {
      fs.unlinkSync(rutaCompleta);
    } catch (e) {
      console.warn('No se pudo borrar archivo local:', e.message);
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

// ================= RUTAS GET =================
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

// ================= RUTAS POST =================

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

// Crear producto
app.post('/api/productos', async (req, res) => {
  try {
    const { vendedor_nombre, nombre, descripcion, precio, disponible, imagen } = req.body;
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
      imagen: rutaImagen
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
    const { titulo, comunidad, tipo_evento, descripcion, fecha_evento, horario_texto, es_gratuito, imagen, ubicacion_maps } = req.body;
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
      ubicacion_maps: ubicacion_maps || {}
    });

    res.status(201).json({ documento: doc });
  } catch (err) {
    console.error('Error en POST /api/eventos:', err);
    res.status(500).json({ error: 'Error al guardar evento.' });
  }
});

// ================= RUTAS PUT (EDITAR) =================

app.put('/api/publicaciones/:id', async (req, res) => {
  try {
    const actual = await Publicacion.findById(req.params.id);
    if (!actual) return res.status(404).json({ error: 'Publicación no encontrada.' });

    const { titulo, categoria, comunidad, autor_nombre, contenido, imagen } = req.body;
    let rutaImagen = actual.imagen || '';
    if (imagen && imagen.startsWith('data:image/')) {
      eliminarArchivoLocal(actual.imagen);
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
    let rutaImagen = actual.imagen || '';
    if (imagen && imagen.startsWith('data:image/')) {
      eliminarArchivoLocal(actual.imagen);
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
    let rutaImagen = actual.imagen || '';
    if (imagen && imagen.startsWith('data:image/')) {
      eliminarArchivoLocal(actual.imagen);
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

    res.json({ documento: actualizado });
  } catch (err) {
    console.error('Error en PUT /api/eventos:', err);
    res.status(500).json({ error: 'Error al actualizar evento.' });
  }
});

// ================= RUTAS DELETE (ELIMINAR) =================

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

// ================= PROXY HACIA VIVIAN (RASPBERRY PI VÍA NGROK) =================
const OLLAMA_NGROK_URL = 'https://dreamy-surreal-spleen.ngrok-free.dev/api/generate';

app.post('/api/vivian', async (req, res) => {
  try {
    const response = await fetch(OLLAMA_NGROK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'ngrok-skip-browser-warning': 'true'
      },
      body: JSON.stringify(req.body)
    });

    if (!response.ok) {
      const detalle = await response.text();
      return res.status(response.status).json({ error: `Ollama/ngrok respondió ${response.status}`, detalle });
    }

    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.error('Error conectando con Ollama vía ngrok:', err);
    res.status(502).json({ error: 'No se pudo conectar con Vivian en la Raspberry Pi.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor listo en: http://localhost:${PORT}`);
});