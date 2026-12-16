import re
import pandas as pd
import pickle
import tensorflow as tf
from sklearn.feature_extraction.text import TfidfVectorizer

def limpiar_texto(texto):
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


df = pd.read_csv('dataset.csv').sample(frac=1, random_state=42).reset_index(drop=True)
textos = df['texto'].apply(limpiar_texto).values
etiquetas = df['etiqueta'].values


vectorizador = TfidfVectorizer(analyzer='char_wb', ngram_range=(3, 5), max_features=4000)
X = vectorizador.fit_transform(textos).toarray()


modelo = tf.keras.Sequential([
    tf.keras.layers.Input(shape=(X.shape[1],)),
    tf.keras.layers.Dense(32, activation='relu'),
    tf.keras.layers.Dropout(0.3),
    tf.keras.layers.Dense(16, activation='relu'),
    tf.keras.layers.Dense(1, activation='sigmoid')
])

modelo.compile(loss='binary_crossentropy', optimizer='adam', metrics=['accuracy'])


print("Entrenando la red neuronal con el dataset ampliado...")
historial = modelo.fit(X, etiquetas, epochs=30, batch_size=16, verbose=0)
precision = round(historial.history['accuracy'][-1] * 100, 2)
print(f"¡Entrenamiento terminado! Precisión alcanzada: {precision}%")


modelo.save('modelo_moderacion.keras')
with open('vectorizador.pickle', 'wb') as handle:
    pickle.dump(vectorizador, handle)

print("Listo: Se guardaron 'modelo_moderacion.keras' y 'vectorizador.pickle'")