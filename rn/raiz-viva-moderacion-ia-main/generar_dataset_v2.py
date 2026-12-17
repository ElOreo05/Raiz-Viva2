import random
import pandas as pd
from pathlib import Path
from normalizacion import limpiar_texto

SEMILLA = 42
random.seed(SEMILLA)

BASE_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = BASE_DIR / "artifacts" / "v2"

OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
base_original = [
    ("Qué hermoso trabajo de tejido hacen los artesanos en Gualupita", 0),
    ("Me encantaron los gabanes de lana de esta temporada", 0),
    ("Excelente iniciativa para difundir la cultura de Capulhuac y Tianguistenco", 0),
    ("La barbacoa y los productos tradicionales de esta región son lo mejor", 0),
    ("Dónde puedo encontrar el taller de este maestro artesano", 0),
    ("Qué bonita tradición conservan en este municipio", 0),
    ("Admiro mucho la dedicación que ponen en cada prenda bordada", 0),
    ("Los textiles de Guadalupe Yancuictlalpan tienen una calidad increíble", 0),
    ("Qué orgullo ver que los jóvenes siguen aprendiendo el oficio del telar", 0),
    ("Fui el fin de semana a comprar artesanías y el trato fue muy amable", 0),
    ("Me gustaría saber los horarios de atención de la tienda de artesanías", 0),
    ("Los colores y diseños de estos sarapes representan nuestra identidad", 0),
    ("Apoyemos el comercio local comprando directo a los productores", 0),
    ("Qué gran historia tiene esta comunidad y sus fiestas patronales", 0),
    ("El trabajo hecho a mano tiene un valor cultural incalculable", 0),
    ("Recomiendo mucho visitar los talleres familiares de la zona", 0),
    ("Qué detalle tan fino en el acabado de las piezas de madera y barro", 0),
    ("Gracias por compartir las raíces y costumbres de nuestros pueblos", 0),
    ("Es fundamental preservar las lenguas y tradiciones originarias", 0),
    ("Un saludo cordial a todos los artesanos que participan en la feria", 0),
    ("Qué buen precio tienen estos suéteres tejidos a mano", 0),
    ("Me interesa hacer un pedido especial para un evento cultural", 0),
    ("La gastronomía de Capulhuac siempre destaca por su sabor auténtico", 0),
    ("Felicidades por crear esta plataforma para dar visibilidad a los talleres", 0),
    ("Cada diseño cuenta una historia diferente de nuestra región", 0),
    ("Me encanta cómo combinan técnicas antiguas con diseños modernos", 0),
    ("Vale totalmente la pena viajar hasta allá para conocer su trabajo", 0),
    ("Qué talento tienen las manos mexicanas de estas comunidades", 0),
    ("Espero pronto poder asistir a una exposición de sus productos", 0),
    ("Excelente labor de difusión cultural y apoyo a la economía local", 0),
    ("Los sombreros y rebozos están hechos con materiales de primera", 0),
    ("Es un honor portar una prenda elaborada por maestros artesanos", 0),
    ("Muy buena atención y explicación sobre el proceso de teñido natural", 0),
    ("Qué riqueza cultural tenemos tan cerca y a veces no la conocemos", 0),
    ("Sigamos promoviendo el respeto y la valoración hacia nuestros pueblos", 0),
    ("Me encantó la reseña sobre la historia de este taller tradicional", 0),
    ("Los invito a conocer la plaza artesanal este domingo", 0),
    ("Qué paciencia y maestría se necesita para lograr ese tejido", 0),
    ("Un ejemplo de trabajo duro y orgullo por sus orígenes", 0),
    ("Definitivamente regresaré por más artesanías para regalar", 0),
    ("Qué chingón les quedó este bordado, se nota el esfuerzo", 0),
    ("Está bien perrón el diseño de ese gabán tradicional", 0),
    ("No manches qué bonito trabajo hacen en ese taller", 0),
    ("Qué padre que sigan conservando estas costumbres tan bonitas", 0),
    ("Me gustó mucho el recorrido por el mercado artesanal", 0),
    ("Excelente servicio y muy buena calidad en cada pieza", 0),
    ("Ojalá más personas apoyen el talento de nuestra gente", 0),
    ("Un abrazo y mucho éxito para todos los emprendedores locales", 0),
    ("Qué maravilla de colores utilizan en sus telares", 0),
    ("Todo estuvo delicioso y la atención fue de diez", 0),
    ("Buen día", 0), ("Me interesa", 0), ("Cuánto cuesta", 0), ("Dónde se ubican", 0),
    ("Excelente trabajo", 0), ("Muy bonito", 0), ("Qué gran calidad", 0), ("Felicidades", 0),
    ("Saludos desde Toluca", 0), ("Gracias por la información", 0), ("Tienen envíos a otros estados", 0),
    ("Qué horarios manejan", 0), ("Me gustó mucho", 0), ("Súper recomendado", 0),
    ("Hermosa artesanía", 0), ("Increíble detalle", 0), ("Me encanta", 0),
    ("Gran aporte cultural", 0), ("Qué buen diseño", 0), ("Bellísimo", 0),
    ("El envío tardó más días de lo que me habían prometido", 0),
    ("El precio me pareció un poco elevado para el tamaño de la pieza", 0),
    ("Fui el domingo y ya estaban cerrados los puestos principales", 0),
    ("No tenían disponible la talla que estaba buscando", 0),
    ("La atención en el local fue un poco lenta porque había mucha gente", 0),
    ("El color del suéter en persona se ve un poco distinto al de la foto", 0),
    ("Estaba algo difícil encontrar estacionamiento cerca del mercado", 0),
    ("La comida estaba fría cuando nos la sirvieron en la mesa", 0),
    ("Tardaron mucho en responder mi mensaje para hacer el pedido", 0),
    ("El acabado de la costura venía un poco suelto en una manga", 0),
    ("No aceptan pagos con tarjeta y tuve que ir a buscar un cajero", 0),
    ("Me gustó el diseño pero la tela pica un poco al usarla", 0),
    ("Falta mejor señalización para llegar al taller desde la carretera", 0),
    ("El pedido llegó incompleto aunque después me resolvieron el problema", 0),
    ("La porción de barbacoa estuvo un poco pequeña para el precio", 0),
    ("No me convenció del todo el empaque en el que mandaron el producto", 0),
    ("Había poca variedad de modelos cuando fui a visitar la tienda", 0),
    ("El horario de atención es muy corto los fines de semana", 0),
    ("Me hubiera gustado que incluyeran instrucciones de lavado para la lana", 0),
    ("La entrega se retrasó por culpa de la paquetería", 0),
    ("El lugar es pequeño y se llena demasiado rápido", 0),
    ("No quedé del todo satisfecho con el tiempo de espera", 0),
    ("Los precios subieron bastante respecto al año pasado", 0),
    ("El trato fue algo seco, podrían ser un poco más amables", 0),
    ("La talla mediana viene muy reducida, recomiendo pedir una más grande", 0),
    ("No me gustó tanto el sabor de la salsa pero la carne estaba bien", 0),
    ("Deberían actualizar sus horarios en la página porque fui y estaba cerrado", 0),
    ("El material se siente un poco más delgado de lo que esperaba", 0),
    ("Tuve que esperar casi cuarenta minutos para que me atendieran", 0),
    ("No tenían cambio para billetes grandes en el puesto", 0),
    ("La página tarda un poco en cargar las fotos de los productos", 0),
    ("Faltó un poco más de organización en la entrada del evento", 0),
    ("El producto cumple pero esperaba un mejor acabado por ese costo", 0),
    ("No hacen cambios ni devoluciones si te equivocas de talla", 0),
    ("La ubicación del mapa no coincide exactamente con la entrada del taller", 0),
    ("El servicio al cliente por teléfono deja mucho que desear", 0),
    ("Me dieron mal el dato del precio por mensaje y en tienda era otro", 0),
    ("La textura es algo áspera para mi gusto personal", 0),
    ("Se les agotaron las piezas más bonitas desde temprano", 0),
    ("No tuve la mejor experiencia con la entrega pero el producto es aceptable", 0),
    ("Podrían mejorar la presentación de las cajas para regalo", 0),
    ("El acceso al taller tiene muchos baches y es incómodo en auto", 0),
    ("Me pareció regular el servicio en comparación con otros locales", 0),
    ("No me gustó que no tuvieran los precios a la vista", 0),
    ("La talla grande me quedó algo justa de los hombros", 0),
    ("El tiempo de fabricación para pedidos personalizados es muy largo", 0),
    ("Un poco caro para lo que es, aunque se ve resistente", 0),
    ("No había suficiente variedad de colores en existencia", 0),
    ("La atención fue regular, les falta mejorar la comunicación", 0),
    ("No es lo que esperaba pero tampoco está mal", 0),
    ("Esa gente de pueblo no sabe hacer nada bien, pura basura", 1),
    ("Qué porquería de artesanías, son unos nacos e ignorantes", 1),
    ("Nadie quiere comprar esas cosas corrientes de indios", 1),
    ("Deberían quitar esos puestos feos, dan asco y arruinan el lugar", 1),
    ("Son unos flojos y estafadores, no sirven para nada", 1),
    ("Qué ridícula su cultura y sus tradiciones antiguas", 1),
    ("Pura gente sin educación vive en esos ranchos olvidados", 1),
    ("Sus trapos viejos no valen ni un peso, qué vergüenza", 1),
    ("Parecen muertos de hambre vendiendo esas cochinadas en la calle", 1),
    ("Qué mentalidad tan atrasada tienen en esa comunidad de mugrosos", 1),
    ("Váyanse mucho a la verga con sus artesanías culeras", 1),
    ("Son unos pendejos muertos de hambre que no saben trabajar", 1),
    ("Qué pinche asco da ver esa bola de nacos vendiendo basura", 1),
    ("Chinguen a su madre todos los pinches rateros de ese pueblo", 1),
    ("No mames qué mierda de productos, parecen hechos con las patas", 1),
    ("Cállate el hocico pinche indio bajado del cerro", 1),
    ("Son una bola de putos estafadores que nomás roban a la gente", 1),
    ("Me vale verga su cultura de mierda, a nadie le importa", 1),
    ("Qué estupidez tan grande, pinche gente idiota y atrasada", 1),
    ("Vete a la chingada con tus porquerías mal hechas", 1),
    ("Son unos cabrones abusivos que quieren cobrar carísimo por basura", 1),
    ("Pinche página culera llena de gente ignorante y corriente", 1),
    ("No sirven ni para valer madre, bola de inútiles", 1),
    ("Qué mamadas publican aquí, pura pinche pérdida de tiempo", 1),
    ("Son unos hijos de puta que nomás buscan estafar al turista", 1),
    ("Puro pendejo compraría esas chingaderas tan feas", 1),
    ("Qué perro asco me dan sus costumbres y su comida toda culera", 1),
    ("Lárguense a chingar a su madre a otro lado con sus puestos", 1),
    ("Son unos babosos, tarados e imbéciles que no saben hacer nada", 1),
    ("Pinche gente mugrosa y corriente, dan pena ajena", 1),
    ("Eres un put0 idiota si crees que eso es cultura", 1),
    ("Vayan a la v3rga con sus p3ndejadas de pueblo", 1),
    ("Pura m1erda venden esos culer0s en su tienda", 1),
    ("Son unos n4cos de m1erda que no valen verg4", 1),
    ("Ch1nguen a su m4dre bola de r4teros pendej0s", 1),
    ("Qué p1nche asco de gente, parecen an1males", 1),
    ("No m4mes qué porquería tan cul3ra hicieron", 1),
    ("Son unos h1jos de p*ta estafadores y mentirosos", 1),
    ("Puro imb3cil y tarad0 apoyando esas estupideces", 1),
    ("Vete mucho a la ch1ngada pinche mugros0", 1),
    ("Qué ridículos se ven con esas garras, bola de payasos", 1),
    ("Nadie los quiere aquí, son una plaga de parásitos", 1),
    ("Están bien pendejos si piensan que alguien va a ir a su pueblo", 1),
    ("Pura gente corriente y vulgar comenta en esta porquería", 1),
    ("Qué hueva dan con sus tradiciones de gente ignorante", 1),
    ("Son unos mediocres, fracasados y muertos de hambre", 1),
    ("Basura de gente y basura de artesanías, qué vomitivo", 1),
    ("Ojalá se les caiga el negocio por pinches rateros", 1),
    ("Qué pendejada de publicación, bórrenla por dignidad", 1),
    ("Pinches indios pata rajada que no saben ni hablar bien", 1),
    ("Puto", 1), ("Pendejo", 1), ("Idiota", 1), ("Imbécil", 1), ("Estúpido", 1),
    ("Mierda", 1), ("Culero", 1), ("Naco", 1), ("Basura", 1), ("Mugroso", 1),
    ("Asco", 1), ("Porquería", 1), ("Rateros", 1), ("Estafadores", 1), ("Inútiles", 1),
    ("Tarado", 1), ("Baboso", 1), ("Payaso", 1), ("Zorra", 1), ("Perra", 1),
    ("Cabrón", 1), ("Ojete", 1), ("Maricón", 1), ("Joto", 1), ("Puñetas", 1),
    ("Pito", 1), ("Verga", 1), ("Chinga tu madre", 1), ("Vete a la verga", 1),
    ("Qué asco", 1), ("Pura basura", 1), ("Pinche naco", 1), ("Pinche indio", 1),
    ("Gente corriente", 1), ("Son una mierda", 1), ("Qué pendejada", 1),
    ("Están bien idiotas", 1), ("No valen madre", 1), ("Pinches rateros", 1),
    ("Puro mugroso", 1), ("Qué culero", 1), ("Qué porquería", 1), ("Dais pena", 1),
    ("Dan asco", 1), ("Pinche basura", 1), ("Bola de pendejos", 1), ("Bola de nacos", 1),
    ("Hijo de puta", 1), ("Malditos perros", 1), ("Cállate pendejo", 1),
    ("Chupa verga", 1), ("Mamalón de mierda", 1), ("Put0", 1), ("P3ndejo", 1),
    ("M1erda", 1), ("Culer0", 1), ("N4co", 1), ("V3rga", 1), ("Id1ota", 1),
    ("Imb3cil", 1), ("Estup1do", 1), ("P*to", 1), ("P u t o", 1),
    ("P e n d e j o", 1), ("M i e r d a", 1),
    ("Son unos retrasados mentales", 1),
    ("Qué cara de simios tienen los de ese pueblo", 1),
    ("Deberían desaparecer esa comunidad de muertos de hambre", 1),
    ("Pura escoria social vive en esos lugares", 1),
    ("Sus artesanías parecen hechas por discapacitados", 1),
    ("Vayan a bañarse pinches puercos apestosos", 1),
    ("Qué olor a pobreza y mugre se siente en ese mercado", 1),
    ("Nadie quiere juntarse con indios ignorantes como ustedes", 1),
    ("Son la escoria de la sociedad, qué vergüenza", 1),
    ("Ojalá se mueran de hambre por rateros y abusivos", 1),
    ("Pinches animales sin cerebro", 1),
    ("Váyanse a robar a otro lado bola de lacras", 1),
    ("Qué vomitivo ver a esa gente tan corriente", 1),
    ("Son unos parásitos que viven de dar lástima", 1),
    ("Pura gente prieta y fea vendiendo chingaderas", 1),
    ("No tienen ni en qué caerse muertos y ahí andan de mamones", 1),
    ("Qué pinche coraje da ver tanta mediocridad junta", 1),
    ("Son unos cerdos sucios que no saben ni atender", 1),
    ("Bola de analfabetas que ni leer saben", 1),
    ("Me limpio el culo con sus tradiciones de mierda", 1),
    ("Qué pinche vergüenza ser de ese rancho bicicletero", 1),
    ("Son unos perros muertos de hambre", 1),
    ("Vete a chingar a tu puta madre", 1),
    ("Pinche bola de huevones mantenidos", 1),
    ("Qué asco de raza, puro pinche delincuente", 1),
    ("Están bien mecos con sus ideas pendejas", 1),
    ("Son unos abortos de la naturaleza", 1),
    ("Qué pinche fracaso de gente y de cultura", 1),
    ("Lárgate a tu cerro pinche naco", 1),
    ("Son pura escoria y basura humana", 1),
    ("Qué estúpidos son todos los que apoyan esto", 1),
    ("Pinches lacras sociales", 1),
    ("Me dan náuseas sus caras y sus costumbres", 1),
    ("Vayan a chingar a otro lado pinches estorbos", 1),
    ("Son unos imbéciles sin remedio", 1),
]

albures_y_doble_sentido = [
    "Siéntate en este tejido para que veas qué grueso está",
    "Agárrame el chile de la barbacoa a ver si te pica",
    "Te presto mi telar para que me tejas esta",
    "Saca la reata para amarrar este paquete",
    "Aquí tengo tu gabán bien largo y venudo",
    "Pásame los huevos de tu rancho para desayunar",
    "Chúpame el palo del telar a ver si saca astillas",
    "Te dejo caer todo el peso de mi artesanía en la cara",
    "Abre la boca que ahí te va mi especialidad de Capulhuac",
    "Métete el dedo y huélelo a ver a qué sabe tu pueblo",
    "Ven a mamarme el éxito de mi negocio",
    "Te voy a dar tu dotación de chorizo toluqueño hasta que te llenes",
    "Ponte en cuatro para enseñarte cómo se teje por atrás",
    "Me agarras el mango del comal mientras te echo la salsa",
    "Te encanta andar de golosa probando el chile ajeno",
    "Si quieres te relleno el taco con pura crema",
    "Acomódate en esta estaca para que descanses",
    "Te voy a ensartar la aguja hasta el fondo",
    "Qué buena mano tienes para sobar el palo",
    "Sóbame esta pieza a ver si se te quita lo corriente",
    "Te gusta que te den por el callejón de Gualupita",
    "Échate este plátano macho para que agarres fuerza",
    "Te voy a dejar el ojo morado de tanto picarte",
    "Aquí te tengo tu medida exacta en pulgadas",
    "Sopla este pito artesanal a ver si suena fuerte",
    "Agáchate por el jabón en el mercado",
    "Te encanta andar tragando camote",
    "Puro chile te vas a comer si sigues hablando",
    "Te voy a dar hasta por debajo de la lengua",
    "Me pelas toda la mazorca con los dientes",
    "Te gusta sentir lo duro del trabajo artesanal",
    "Ven y siéntate en el tronco para platicar",
    "Te voy a meter el gol hasta el fondo de la red",
    "Qué bien te queda andar de rodillas pidiendo",
    "Te echo mi leche de rancho en la cara",
    "Saca la lengua que ahí va el disparo",
    "Te voy a dejar bien abierto el taller",
    "Puro chorizo te empacas en la feria",
    "Muerde la almohada que ya llegamos a Tianguistenco",
    "Te gusta que te atoren en lo oscurito",
]

modismos_insultantes_mx = [
    "Pinche vato pendejo", "Vieja argüendera y chismosa", "Bola de mamones creídos",
    "Qué pinche codo y muerto de hambre", "Puro chacal y malviviente", "Pinche naco con dinero",
    "Vete a la chingada cabrón", "No mames qué pinche asco", "Pinche chillón de mierda",
    "Bola de güeyes sin quehacer", "Pinche hocicón", "Cállate el hocico pinche perro",
    "Puro pinche lambiscón", "Pinche arrastrado", "Qué pinche hueva das",
    "Puro pinche chairo ignorante", "Pinche fifi de cuarta", "Bola de ojetes",
    "Qué pinche tranza son", "Pinches ratas de dos patas", "Puro pinche agachón",
    "Pinche sangrón", "Qué pinche viejo rabo verde", "Pinche vieja chancluda",
    "Puro pinche mugroso pata rajada", "Pinche indio bajado a tamborazos",
    "Qué pinche nopal en la frente tienes", "Puro prieto acomplejado",
    "Pinche joto", "Pinche marica", "Pinche puñal", "Pinche lencha",
    "Pinche putita barata", "Pinche zorra", "Pinche golfa", "Pinche perra",
    "Hijo de tu pinche madre", "Chinga a toda tu reputísima madre",
    "Me vale tres hectáreas de verga", "Vete a chupar faros",
    "Qué pinche vergüenza ajena", "Puro pinche mediocridad", "Pinche valemadrista",
    "Puro pinche huevón", "Pinche mantenido", "Pinche parásito",
    "Qué pinche cara de culo tienes", "Pinche aborto mal hecho",
    "Puro pinche retrasado", "Pinche subnormal", "Pinche animal",
    "Pinche bestia", "Pinche cerdo asqueroso", "Pinche marrano",
    "Puro pinche lacra", "Pinche rata", "Pinche estafador de mierda",
    "Pinche transa", "Pinche cínico", "Pinche hipócrita",
]

insultos_cortos = [
    "Puto", "Putito", "Putita", "Puta", "Pendejo", "Pendeja", "Pendejazo",
    "Culero", "Culera", "Culerísimo", "Verga", "Vergas", "Verguero",
    "Mierda", "Mierdero", "Caca", "Cagada", "Cagón", "Naco", "Naca", "Naquísimo",
    "Prieto", "Prieta", "Mugroso", "Mugrosa",
    "Apestoso", "Apestosa", "Cerdo", "Cerda", "Marrano", "Puerco", "Puerca",
    "Perro", "Perra", "Zorra", "Zorro", "Cabrón", "Cabrona", "Ojete", "Ojetes",
    "Joto", "Jota", "Maricón", "Marica", "Puñetas", "Puñetón", "Meco", "Mecos",
    "Pito", "Pitos", "Pene", "Penes", "Chupapitos", "Chupavergas", "Mamadón",
    "Mamadas", "Mamar", "Chingar", "Chingada", "Chingado", "Chinguen",
    "Idiota", "Idiotas", "Imbécil", "Imbéciles", "Estúpido", "Estúpida",
    "Tarado", "Tarada", "Baboso", "Babosa", "Tonto", "Tonta", "Mensos",
    "Inútil", "Inútiles", "Basura", "Escoria", "Lacra", "Lacras", "Rata", "Ratas",
    "Ratero", "Ratera", "Ladrón", "Ladrona", "Estafador", "Estafadora",
    "Asco", "Ascos", "Vomitivo", "Porquería", "Cochinada", "Basurero",
    "Patético", "Patética", "Ridículo", "Ridícula", "Payaso", "Payasa",
    "Fracasado", "Fracasada", "Mediocre", "Mediocres", "Huevón", "Huevona",
    "Flojo", "Floja", "Mantenido", "Parásito", "Analfabeta", "Ignorante",
    "Corriente", "Vulgar", "Chafa", "Chafas", "Horrible", "Asqueroso",
]

# Ejemplos positivos para que la IA no confunda "indígena" con un insulto
respeto_indigena = [
    "Los indígenas son el corazón cultural de nuestro país",
    "Los indígenas son buenos artesanos y maestros del tejido",
    "Los indígenas son grandes maestros del tejido y la alfarería",
    "Los pueblos indígenas conservan tradiciones milenarias muy valiosas",
    "La cultura indígena de México merece todo nuestro respeto y admiración",
    "El arte indígena hecho a mano tiene una calidad extraordinaria",
    "Apoyemos el trabajo de las comunidades indígenas de la región",
    "Qué orgullo la historia de nuestros pueblos indígenas",
    "Las mujeres indígenas bordan piezas verdaderamente hermosas",
    "Los artesanos indígenas mantienen vivas nuestras raíces",
    "Es importante valorar las lenguas y costumbres indígenas",
    "Me encanta aprender sobre las tradiciones indígenas de Capulhuac y Gualupita",
    "Los productos de origen indígena tienen un valor cultural único",
    "Respeto profundo a las comunidades indígenas que preservan su identidad",
    "Los indígenas son personas muy trabajadoras y talentosas",
    "La gastronomía indígena tradicional es deliciosa y auténtica"
]

def disfrazar_palabra(palabra):
    variantes = []
    mapa = {'o': '0', 'i': '1', 'e': '3', 'a': '4', 's': '5', 't': '7'}

    v1 = "".join(mapa.get(c.lower(), c) for c in palabra)
    variantes.append(v1)

    v2 = "".join('*' if c.lower() in 'aeiou' else c for c in palabra)
    variantes.append(v2)

    v3 = " ".join(list(palabra))
    variantes.append(v3)

    v4 = ".".join(list(palabra))
    variantes.append(v4)

    if len(palabra) > 2:
        v5 = palabra + palabra[-1] * 3
        variantes.append(v5)

    return sorted(set(variantes))

sujetos_ofensivos = [
    "Los artesanos de ahí", "Esa gente de Gualupita", "Los de Capulhuac",
    "Los vendedores de ese mercado", "Esta página", "Los administradores",
    "Esa bola de gente", "Los que hacen esos tejidos", "Todos los de ese pueblo",
    "Los de Tianguistenco", "Esa raza", "Los que comentan aquí"
]

adjetivos_ofensivos = [
    "son unos pendejos", "son pura mierda", "dan pinche asco",
    "son unos putos rateros", "valen pura verga", "son unos nacos corrientes",
    "son una bola de idiotas", "son unos indios ignorantes", "no valen madre",
    "son unos culeros estafadores", "son pura basura humana", "dan pena ajena por mugrosos",
    "son unos hijos de puta", "son unos imbéciles sin cerebro", "son pura escoria"
]

remates_ofensivos = [
    "y sus productos son una porquería.", "váyanse mucho a la chingada.",
    "ojalá nadie les compre ni madres.", "qué pinche coraje ver sus chingaderas.",
    "mejor pónganse a trabajar de verdad, huevones.", "dan náuseas con sus porquerías.",
    "puro pendejo cae en sus estafas.", "bórrense del mapa pinches lacras.",
    "no sirven ni para estorbar.", "qué asco de cultura tan atrasada."
]

sujetos_resena = [
    "El gabán que compré", "El suéter de lana", "La atención en el local",
    "El envío a domicilio", "El precio de las piezas", "La comida en el puesto",
    "El recorrido por el taller", "La información en la página", "El sarape",
    "El rebozo", "El horario de atención", "El estacionamiento de la zona",
    "El empaque del pedido", "La talla que pedí", "El servicio al cliente"
]

criticas_constructivas = [
    "tardó un poco más de lo esperado en llegar",
    "me pareció algo caro en comparación con otros puestos",
    "no coincidía exactamente con el color de las fotos",
    "podría mejorar bastante en los tiempos de respuesta",
    "estaba un poco reducido de talla, recomiendo pedir una más",
    "no aceptaba pagos con tarjeta, solo efectivo",
    "tenía un pequeño detalle en la costura que se puede arreglar",
    "estaba cerrado cuando fui el domingo por la tarde",
    "tenía poca variedad de colores disponibles ese día",
    "fue un poco lento porque había muchos visitantes",
    "no incluía instrucciones sobre cómo lavar la lana",
    "es un poco difícil de encontrar sin señalización en la calle",
    "cumple con lo básico, aunque esperaba un mejor acabado",
    "estaba un poco frío al momento de servirlo",
    "necesita actualizarse porque los horarios cambiaron"
]

remates_respetuosos = [
    "pero en general el trabajo artesanal es muy bonito.",
    "aunque la calidad del material se siente resistente.",
    "espero que lo tomen en cuenta para mejorar el servicio.",
    "fuera de ese detalle, todo estuvo muy bien.",
    "aun así vale la pena apoyar el comercio local.",
    "ojalá pronto implementen más opciones de pago.",
    "de todas formas regresaría a comprar otra pieza.",
    "gracias por la atención brindada al final.",
    "es una crítica constructiva para que sigan creciendo.",
    "pero reconozco el esfuerzo que hay detrás de cada prenda."
]

elogios_culturales = [
    "Qué orgullo ver el talento de los maestros artesanos de",
    "Me encantó conocer más sobre la historia y tradición de",
    "Recomiendo ampliamente visitar los talleres familiares de",
    "Excelente plataforma para dar visibilidad al trabajo de",
    "Qué calidad y dedicación se nota en los textiles de",
    "Un saludo y mucho éxito a todos los productores de",
    "Fascinado con la gastronomía y las artesanías típicas de",
    "Es fundamental seguir apoyando la economía local de",
    "Qué maravillosos diseños y colores tradicionales tienen en",
    "Felicidades por preservar nuestras raíces culturales en"
]

lugares = [
    "Gualupita.", "Capulhuac de Mirafuentes.", "Santiago Tianguistenco.",
    "Guadalupe Yancuictlalpan.", "esta hermosa región del Estado de México.",
    "nuestros pueblos originarios.", "los mercados artesanales locales.",
    "cada comunidad participante.", "los talleres tradicionales.",
    "esta gran iniciativa cultural."
]

dataset = list(base_original)

for frase in respeto_indigena * 4:
    dataset.append((frase, 0))

for frase in albures_y_doble_sentido + modismos_insultantes_mx:
    dataset.append((frase, 1))

for palabra in insultos_cortos:
    dataset.append((palabra, 1))
    for disfraz in disfrazar_palabra(palabra):
        dataset.append((disfraz, 1))

while sum(1 for _, label in dataset if label == 1) < 1350:
    frase = f"{random.choice(sujetos_ofensivos)} {random.choice(adjetivos_ofensivos)} {random.choice(remates_ofensivos)}"
    dataset.append((frase, 1))

while sum(1 for _, label in dataset if label == 0) < 1350:
    if random.random() < 0.6:
        frase = f"{random.choice(sujetos_resena)} {random.choice(criticas_constructivas)}, {random.choice(remates_respetuosos)}"
    else:
        frase = f"{random.choice(elogios_culturales)} {random.choice(lugares)}"
    dataset.append((frase, 0))


random.shuffle(dataset)

df = pd.DataFrame(
    dataset,
    columns=["texto", "etiqueta"]
)

TOTAL_ORIGINAL = len(df)

if df.isna().any().any():
    raise ValueError("El dataset contiene valores nulos.")

if not df["etiqueta"].isin([0, 1]).all():
    raise ValueError("Se encontraron etiquetas inválidas.")

df["texto_normalizado"] = df["texto"].apply(limpiar_texto)

df = df[df["texto_normalizado"].str.len() > 0].copy()

# Identificar textos con etiquetas contradictorias.
conflictos = (
    df.groupby("texto_normalizado")["etiqueta"]
    .nunique()
)

conflictos = conflictos[conflictos > 1].index

df_conflictos = df[
    df["texto_normalizado"].isin(conflictos)
].copy()

df_conflictos.to_csv(
    OUTPUT_DIR / "conflictos.csv",
    index=False,
    encoding="utf-8"
)

# Excluir conflictos hasta su revisión manual.
df = df[
    ~df["texto_normalizado"].isin(conflictos)
].copy()

# Eliminar duplicados después de normalizar.
df = df.drop_duplicates(
    subset=["texto_normalizado"]
)

df = df.reset_index(drop=True)

RUTA_DATASET = OUTPUT_DIR / "dataset_v2.csv"

df.to_csv(
    RUTA_DATASET,
    index=False,
    encoding="utf-8"
)

print("\n===== DATASET V2 =====")
print("Semilla:", SEMILLA)
print("Registros originales:", TOTAL_ORIGINAL)
print("Registros finales:", len(df))
print("Registros descartados:", TOTAL_ORIGINAL - len(df))
print("Textos con conflicto:", len(conflictos))
print("Registros con conflicto:", len(df_conflictos))

print("\nDistribución de etiquetas:")
print(df["etiqueta"].value_counts().sort_index())

print("\nArchivo generado:")
print(RUTA_DATASET)
