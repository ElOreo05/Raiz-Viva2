from pathlib import Path
import json
import numpy as np
import tensorflow as tf
from sklearn.feature_extraction.text import TfidfVectorizer
from normalizacion import limpiar_texto

OUT = Path(__file__).resolve().parent/'artifacts'/'v2'

def cargar():
    data = json.loads((OUT/'vectorizador.json').read_text(encoding='utf-8'))
    vec = TfidfVectorizer(analyzer='char',ngram_range=(3,5),vocabulary=data['vocabulary'],dtype=np.float32)
    vec.idf_ = np.asarray(data['idf'],dtype=np.float32)
    model = tf.keras.models.load_model(OUT/'modelo_v2.keras',compile=False,safe_mode=True)
    threshold = json.loads((OUT/'metricas.json').read_text(encoding='utf-8'))['threshold']
    return vec,model,threshold

def main():
    vec,model,threshold = cargar()
    samples = ['El paquete llegó tarde y solicito una devolución.', 'Me interesa conocer el proceso de teñido.', 'No recomiendo este servicio.', 'Tu opinión no merece respeto, eres un inútil.']
    scores = model.predict(vec.transform([limpiar_texto(s) for s in samples]).toarray(),verbose=0).ravel()
    for s,p in zip(samples,scores): print(f'{p:.4f} | {"REVISAR" if p>=threshold else "PERMITIR"} | {s}')

if __name__=='__main__': main()
