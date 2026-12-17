from pathlib import Path
import ast, json, hashlib
import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.model_selection import GroupShuffleSplit
from sklearn.utils.class_weight import compute_class_weight
from sklearn.metrics import f1_score, classification_report, confusion_matrix
from normalizacion import limpiar_texto, VERSION_NORMALIZACION

BASE = Path(__file__).resolve().parent
OUT = BASE / 'artifacts' / 'v2'
SEED = 42

def familias(df):
    # Leer únicamente literales del generador; no ejecutar su código.
    tree = ast.parse((BASE / 'generar_dataset.py').read_text(encoding='utf-8-sig'))
    lists = {}
    for node in tree.body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name):
            try: lists[node.targets[0].id] = ast.literal_eval(node.value)
            except (ValueError, TypeError): pass
    prefixes = []
    for name in ('sujetos_ofensivos','sujetos_resena','elogios_culturales'):
        for i, s in enumerate(lists[name]):
            prefixes.append((limpiar_texto(s), f'{name}:{i}'))
    prefixes.sort(key=lambda x: -len(x[0]))
    # Agrupar variantes de una palabra con su raíz.
    variants = {}
    for i, word in enumerate(lists['insultos_cortos']):
        w = word.lower()
        forms = [w, w.translate(str.maketrans('oieast','013457')), ''.join('*' if c in 'aeiou' else c for c in w), ' '.join(w), '.'.join(w), w+w[-1]*3]
        for form in forms: variants.setdefault(limpiar_texto(form), f'palabra:{i}')
    groups = []
    for s in df.texto_normalizado:
        group = variants.get(s)
        if group is None:
            group = next((g for p,g in prefixes if s == p or s.startswith(p+' ')), None)
        groups.append(group or 'individual:'+s)
    return np.array(groups)

def split(y, groups):
    # Elegir por tamaño y balance, nunca por rendimiento del modelo.
    best = None
    for a,b in GroupShuffleSplit(n_splits=100,test_size=.30,random_state=SEED).split(y,y,groups):
        for v,t in GroupShuffleSplit(n_splits=10,test_size=.5,random_state=SEED).split(b,y[b],groups[b]):
            parts = (a,b[v],b[t])
            if any(len(np.unique(y[p])) != 2 for p in parts): continue
            score = sum(abs(len(p)/len(y)-target)+abs(y[p].mean()-y.mean()) for p,target in zip(parts,(.7,.15,.15)))
            if best is None or score < best[0]: best = (score,parts)
    if best is None: raise ValueError('No se pudo separar ambos grupos de clases')
    return best[1]

def main():
    tf.keras.utils.set_random_seed(SEED)
    df = pd.read_csv(OUT/'dataset_v2.csv',keep_default_na=False)
    if not df.etiqueta.isin([0,1]).all(): raise ValueError('Etiquetas inválidas')
    texts = df.texto.map(limpiar_texto)
    if not texts.equals(df.texto_normalizado) or texts.duplicated().any() or (texts=='').any(): raise ValueError('Dataset inconsistente')
    y = df.etiqueta.to_numpy(dtype=int)
    groups = familias(df)
    a,v,t = split(y,groups)
    vec = TfidfVectorizer(analyzer='char',ngram_range=(3,5),max_features=4000,dtype=np.float32)
    xa = vec.fit_transform(texts.iloc[a]).toarray()
    xv = vec.transform(texts.iloc[v]).toarray()
    xt = vec.transform(texts.iloc[t]).toarray()
    model = tf.keras.Sequential([tf.keras.Input(shape=(xa.shape[1],)),tf.keras.layers.Dense(32,activation='relu'),tf.keras.layers.Dropout(.3),tf.keras.layers.Dense(16,activation='relu'),tf.keras.layers.Dense(1,activation='sigmoid')])
    model.compile(optimizer='adam',loss='binary_crossentropy',metrics=['accuracy'])
    weights = dict(zip([0,1],compute_class_weight('balanced',classes=np.array([0,1]),y=y[a])))
    model.fit(xa,y[a],validation_data=(xv,y[v]),epochs=50,batch_size=16,class_weight=weights,callbacks=[tf.keras.callbacks.EarlyStopping(monitor='val_loss',patience=5,restore_best_weights=True)],verbose=2)
    pv = model.predict(xv,verbose=0).ravel()
    threshold = float(max(np.arange(.3,.81,.05),key=lambda z:f1_score(y[v],pv>=z,average='macro')))
    pt = model.predict(xt,verbose=0).ravel()
    pred = (pt>=threshold).astype(int)
    report = classification_report(y[t],pred,output_dict=True,zero_division=0)
    metrics = {'threshold':threshold,'normalizacion':VERSION_NORMALIZACION,'dataset_sha256':hashlib.sha256((OUT/'dataset_v2.csv').read_bytes()).hexdigest(),'sizes':dict(zip(['train','validation','test'],map(len,(a,v,t)))),'confusion_matrix':confusion_matrix(y[t],pred,labels=[0,1]).tolist(),'report':report}
    # JSON en lugar de pickle. Guardar vocabulario e IDF para reconstruir TF-IDF.
    (OUT/'vectorizador.json').write_text(json.dumps({'vocabulary':vec.vocabulary_,'idf':vec.idf_.tolist()},default=lambda x:int(x)),encoding='utf-8')
    model.save(OUT/'modelo_v2.keras')
    (OUT/'metricas.json').write_text(json.dumps(metrics,indent=2),encoding='utf-8')
    df.assign(grupo=groups,conjunto='').assign(conjunto=np.select([np.isin(np.arange(len(df)),a),np.isin(np.arange(len(df)),v)],['train','validation'],default='test')).to_csv(OUT/'particiones.csv',index=False)
    print(json.dumps(metrics,indent=2))

if __name__=='__main__': main()
