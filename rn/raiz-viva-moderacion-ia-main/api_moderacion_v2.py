from contextlib import asynccontextmanager
import math
import re
from threading import Lock
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field
from evaluar_v2 import cargar
from normalizacion import limpiar_texto

# Indicadores de revisión, no pruebas concluyentes de infracción.
PATRON = re.compile(r'\b(?:eres|eres un|eres una)\s+(?:inútil|inutil|idiota|imbécil|imbecil)\b')
lock = Lock()

@asynccontextmanager
async def lifespan(app):
    app.state.vec, app.state.model, app.state.threshold = cargar()
    if not math.isfinite(app.state.threshold) or not 0 < app.state.threshold < 1:
        raise RuntimeError('Umbral inválido')
    yield

app = FastAPI(title='Raíz Viva - Moderación V2', lifespan=lifespan)

class ComentarioInput(BaseModel):
    model_config = ConfigDict(extra='forbid', strict=True)
    texto: str = Field(min_length=1, max_length=240)

@app.get('/')
def inicio():
    return {'estado': 'activo', 'version': 2}

@app.post('/moderar')
def moderar(datos: ComentarioInput):
    texto = limpiar_texto(datos.texto)
    if not texto:
        raise HTTPException(422, 'Comentario sin texto evaluable')
    if not lock.acquire(blocking=False):
        raise HTTPException(503, 'Moderación ocupada')
    try:
        vector = app.state.vec.transform([texto]).toarray()
        score = float(app.state.model.predict(vector, verbose=0)[0][0])
        if not math.isfinite(score) or not 0 <= score <= 1:
            raise ValueError('Puntuación inválida')
    except Exception:
        raise HTTPException(503, 'Moderación no disponible') from None
    finally:
        lock.release()
    revisar = bool(PATRON.search(texto)) or score >= app.state.threshold
    return {'version': 2, 'decision': 'revisar' if revisar else 'permitir',
            'aprobado': not revisar, 'probabilidad_ofensivo': round(score * 100, 2),
            'motivo': 'Revisión necesaria' if revisar else 'Sin alerta automática'}
