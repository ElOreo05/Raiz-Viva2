import re
import pickle
import tensorflow as tf

RAICES_PROHIBIDAS = [
    r'put[oaie]', r'pendej', r'verga', r'mierd', r'ching', r'culer',
    r'pene', r'mamad', r'idiota', r'imbecil', r'estupid',
    r'cabron', r'zorra', r'perra', r'ojete', r'maric', r'joto', r'puñet'
]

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

def contiene_raiz_prohibida(texto_limpio):
    for patron in RAICES_PROHIBIDAS:
        if re.search(patron, texto_limpio):
            return True
    return False


modelo = tf.keras.models.load_model('modelo_moderacion.keras')
with open('vectorizador.pickle', 'rb') as handle:
    vectorizador = pickle.load(handle)

print("\n--- PRUEBAS---")
print("Escribe 'salir' para terminar.\n")

while True:
    frase = input("Escribe una publicación de prueba: ")
    if frase.lower() == 'salir':
        break
    if not frase.strip():
        continue

    frase_limpia = limpiar_texto(frase)

    if contiene_raiz_prohibida(frase_limpia):
        print(f"RECHAZADO (Filtro directo) -> Leído como: '{frase_limpia}'\n")
        continue

    vector = vectorizador.transform([frase_limpia]).toarray()
    probabilidad = modelo.predict(vector, verbose=0)[0][0]
    porcentaje = round(probabilidad * 100, 2)

    if probabilidad > 0.55:
        print(f"RECHAZADO por IA ({porcentaje}% ofensivo) -> Leído como: '{frase_limpia}'\n")
    else:
        print(f"APROBADO ({porcentaje}% ofensivo) -> Leído como: '{frase_limpia}'\n")