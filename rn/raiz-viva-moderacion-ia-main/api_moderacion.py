import re
import pickle
import tensorflow as tf
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

app = FastAPI(title="API de Moderación Cultural - Raíz Viva")

# Permitir peticiones desde el backend de Node.js o el navegador
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Capa 1: Raíces explícitas que se bloquean al instante
RAICES_PROHIBIDAS = [
    r'put[oaie]', r'pendej', r'verga', r'mierd', r'ching', r'culer',
    r'pene', r'mamad', r'idiota', r'imbecil', r'estupid',
    r'cabron', r'zorra', r'perra', r'ojete', r'maric', r'joto', r'puñet'
]

def limpiar_texto(texto: str) -> str:
    texto = str(texto).lower()
    reemplazos = {
        '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't',
        '@': 'a', '$': 's', '!': 'i', '*': 'u'
    }
    for simbolo, letra in reemplazos.items():
        texto = texto.replace(simbolo, letra)
    
    texto = re.sub(r'[^a-záéíóúñü\s]', '', texto)
    texto = re.sub(r'\b([a-záéíóúñü])\s+(?=[a-záéíóúñü]\b)', r'\1', texto)
    texto = re.sub(r'(.)\1{2,}', r'\1', texto)
    return texto.strip()

def contiene_raiz_prohibida(texto_limpio: str) -> bool:
    return any(re.search(patron, texto_limpio) for patron in RAICES_PROHIBIDAS)

# Cargar Red Neuronal y Vectorizador una sola vez al iniciar la API
modelo = tf.keras.models.load_model('modelo_moderacion.keras')
with open('vectorizador.pickle', 'rb') as handle:
    vectorizador = pickle.load(handle)

class ComentarioInput(BaseModel):
    texto: str

@app.get("/")
def inicio():
    return {"estado": "activo", "servicio": "API de Moderación Cultural - Raíz Viva"}

@app.post("/moderar")
def moderar_comentario(datos: ComentarioInput):
    frase_limpia = limpiar_texto(datos.texto)

    # Filtro directo por raíces
    if contiene_raiz_prohibida(frase_limpia):
        return {
            "aprobado": False,
            "probabilidad_ofensivo": 100.0,
            "motivo": "Lenguaje explícito detectado"
        }

    # Evaluación por Red Neuronal
    vector = vectorizador.transform([frase_limpia]).toarray()
    probabilidad = float(modelo.predict(vector, verbose=0)[0][0])
    porcentaje = round(probabilidad * 100, 2)
    es_aprobado = probabilidad <= 0.55

    return {
        "aprobado": es_aprobado,
        "probabilidad_ofensivo": porcentaje,
        "motivo": "Aprobado" if es_aprobado else "Contenido ofensivo o albur detectado"
    }
