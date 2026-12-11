// Spanish for the pages that exist only once, in English (store, products, cart, checkout, order
// confirmation, my account, privacy, terms). The middleware swaps each visible text node / attribute
// whose whitespace-collapsed text matches a key, when the visitor's language is Spanish.
// Keys must be the exact English text as it appears on the page (collapse runs of whitespace).
// Product names are also used by the cart API and the order emails (see productNameEs).

export const ES = {
  // ---- header, menu, footer
  "Home": "Inicio", "Who we are": "Quienes somos", "Our wines": "Nuestros vinos", "Experiences": "Experiencias",
  "Events": "Eventos", "The Residences": "Residencias", "Reservation": "Reservación", "Store": "Tienda",
  "Contact Us": "Contáctanos", "Menu": "Menú", "Skip to content": "Saltar al contenido",
  "Address": "Dirección", "Azua 71003, DOM": "Azua 71003, República Dominicana",
  "Indulge in sustainable tropical wines, stunning bay views, and luxurious living amidst nature’s beauty for an unforgettable getaway or residence.":
    "Disfrute de vinos tropicales sostenibles, impresionantes vistas de la bahía y una vida de lujo en medio de la belleza natural, ya sea para una escapada o una residencia inolvidable.",
  "SIGN UP TO OUR NEWSLETTER": "SUSCRÍBETE A NUESTRO BOLETÍN INFORMATIVO", "Submit": "Suscribirse",
  "Privacy Policy": "Política de privacidad", "Terms of Use": "Términos de uso",
  "Llamadas · Calls": "Llamadas", "WhatsApp (solo mensajes · messages only)": "WhatsApp (solo mensajes)",
  "(llamadas / calls) or WhatsApp": "(llamadas) o WhatsApp",
  "SIP AND SEA - OcoaBay is Now Open on Fridays! Only by paid reservation. For more information, click on the link.":
    "SIP AND SEA - ¡OcoaBay ahora abre los viernes! Solo con reserva pagada. Para más información, haz clic en el enlace.",
  "Community": "Comunidad", "Founders Story": "Historia de los fundadores", "Sustainability": "Sostenibilidad",
  "Media": "Medios", "Vineyard & Wine": "Viñedo y vino", "Gastronomy": "Gastronomía", "Garden": "Jardín",
  "Beach and Pool": "Playa y piscina", "Wellness": "Bienestar", "Wine Tasting room": "Sala de cata de vinos",
  "Wine Tour & Tasting": "Tour de vinos y cata", "Full OcoaBay Experience": "Experiencia OcoaBay completa",
  "Welcome to OcoaBay – A Wine, Vineyard & Luxury Resort": "Bienvenido a OcoaBay – Viñedo, bodega y resort de lujo",

  // ---- store / categories
  "Shop": "Tienda", "STORE OCOABAY": "TIENDA OCOABAY", "OcoaBay Market": "Mercado OcoaBay", "Products": "Productos",
  "Services": "Servicios", "Experience": "Experiencia", "Wine": "Vino", "Categories:": "Categorías:",
  "Add to cart": "Añadir al carrito", "Read more": "Ver más", "Out of stock": "Agotado", "Order Now": "Ordenar ahora",
  "Order right now": "Ordena ahora", "Price range: $50.00 through $140.00": "Rango de precios: $50.00 a $140.00",
  "Products - Ocoabay": "Productos - Ocoabay", "Products Archives - Ocoabay": "Productos - Ocoabay",
  "Services Archives - Ocoabay": "Servicios - Ocoabay", "Experience Archives - Ocoabay": "Experiencias - Ocoabay",
  "Wine Archives - Ocoabay": "Vinos - Ocoabay", "EarthMade Archives - Ocoabay": "EarthMade - Ocoabay",
  "Shop by Category – OcoaBay": "Tienda por categoría – OcoaBay", "Shop by Tag – OcoaBay": "Tienda por etiqueta – OcoaBay",
  "In the Products category users will find a collection of premium items that reflect the essence of the vineyard and its offerings. This category includes OcoaBay’s signature wines, such as the tropical varieties produced on-site, along with exclusive wine bundles and limited-edition releases. Additionally, there are gourmet products like artisanal jams, olive oils, and locally crafted goods that pair perfectly with the wines. The category may also feature branded merchandise, such as glassware, apparel, and gift sets, allowing customers to take home a piece of the OcoaBay experience.":
    "En la categoría Productos encontrarás una colección de artículos premium que reflejan la esencia del viñedo. Incluye los vinos insignia de OcoaBay, como las variedades tropicales producidas en la finca, junto con paquetes de vino exclusivos y ediciones limitadas. También hay productos gourmet como mermeladas artesanales, aceites de oliva y productos locales que combinan perfectamente con los vinos. La categoría puede incluir artículos de la marca, como copas, ropa y sets de regalo, para que te lleves a casa un pedazo de la experiencia OcoaBay.",
  "In the Services category users can explore a curated selection of experiences that enhance their visit to the vineyard and resort. This category includes options such as guided tours, wine tasting packages, and exclusive access to special events. Guests can also book unique offerings like the Vineyard Tour and Tasting Experience, reservations for the Clubhouse facilities, and add-on services like private transportation or personalized event hosting. Each service is designed to offer a memorable and immersive experience that showcases the best of OcoaBay’s wine culture and natural surroundings.":
    "En la categoría Servicios encontrarás una selección de experiencias que enriquecen tu visita al viñedo y al resort: tours guiados, paquetes de cata de vinos y acceso exclusivo a eventos especiales. También puedes reservar experiencias únicas como el Tour del Viñedo y Cata, reservas para las instalaciones del Club House y servicios adicionales como transporte privado u organización personalizada de eventos. Cada servicio está pensado para ofrecer una experiencia memorable que muestra lo mejor de la cultura del vino y el entorno natural de OcoaBay.",
  "Where to Find Us & Purchase Our Products": "Dónde encontrarnos y comprar nuestros productos",
  "Wondering where you can get your hands on our products? We’re closer than you think! You can find us in the beautiful Dominican Republic, with 3 sales points in:":
    "¿Te preguntas dónde conseguir nuestros productos? ¡Estamos más cerca de lo que crees! Nos encuentras en la hermosa República Dominicana, con 3 puntos de venta en:",
  "In OcoaBay": "En OcoaBay", "Santo Domingo:": "Santo Domingo:", "Dominican Republic:": "República Dominicana:",
  "If you prefer convenience, we can also deliver our products directly to your door. Contact us": "Si lo prefieres, también podemos llevar nuestros productos a tu puerta. Contáctanos",
  "to arrange your delivery and enjoy the best of OcoaBay from anywhere.": "para coordinar tu entrega y disfrutar lo mejor de OcoaBay desde cualquier lugar.",
  "Delivery info": "Información de entrega",

  // ---- product page chrome
  "Product information": "Información del producto", "Related products": "Productos relacionados", "Related Products": "Productos relacionados",
  "SKU:": "SKU:", "Includes:": "Incluye:", "Important note:": "Nota importante:", "Important Notes:": "Notas importantes:",
  "Origin:": "Origen:", "Essence:": "Esencia:", "Aroma": "Aroma", "Aroma:": "Aroma:", "Flavor Profile": "Perfil de sabor",
  "Flavor Profile:": "Perfil de sabor:", "Body and Structure": "Cuerpo y estructura", "Body and Structure:": "Cuerpo y estructura:",
  "Duration": "Duración", "Available Times": "Horarios disponibles", "Operating Hours:": "Horario:",
  "Select amount": "Selecciona el monto", "Set an amount": "Elige un monto", "Choose your image": "Elige tu imagen",
  "RECIPIENT INFO": "DATOS DEL DESTINATARIO", "YOUR INFO": "TUS DATOS", "To:": "Para:", "From:": "De:", "Message:": "Mensaje:",
  "Subject to availability for each harvest.": "Sujeto a disponibilidad en cada cosecha.",

  // ---- product names (also used by cart + emails)
  "Kibay": "KiBay Espumante", "Rosé": "Rosé", "Red Wine": "Vino tinto", "French Colombard": "French Colombard",
  "Figs Jam": "Mermelada de higo", "Mango Jam": "Mermelada de mango", "Pitahaya Jam": "Mermelada de pitahaya",
  "Tamarind Jam": "Mermelada de tamarindo", "Organic Honey": "Miel orgánica", "Gift card": "Tarjeta de regalo",
  "OcoaBay Full Experience": "Experiencia Completa OcoaBay", "OcoaBay Wine Tours experience": "Tour de Vinos OcoaBay",
  "OcoaBay ClubHouse Experience": "Experiencia Club House OcoaBay",
  "Kibay - Ocoabay": "KiBay Espumante - Ocoabay", "Rosé - Ocoabay": "Rosé - Ocoabay", "Red Wine - Ocoabay": "Vino tinto - Ocoabay",
  "French Colombard - Ocoabay": "French Colombard - Ocoabay", "Figs Jam - Ocoabay": "Mermelada de higo - Ocoabay",
  "Mango Jam - Ocoabay": "Mermelada de mango - Ocoabay", "Pitahaya Jam - Ocoabay": "Mermelada de pitahaya - Ocoabay",
  "Tamarind Jam - Ocoabay": "Mermelada de tamarindo - Ocoabay", "Organic Honey - Ocoabay": "Miel orgánica - Ocoabay",
  "Gift card - Ocoabay": "Tarjeta de regalo - Ocoabay", "OcoaBay Full Experience - Ocoabay": "Experiencia Completa OcoaBay - Ocoabay",
  "OcoaBay Wine Tours experience - Ocoabay": "Tour de Vinos OcoaBay - Ocoabay", "OcoaBay ClubHouse Experience - Ocoabay": "Experiencia Club House OcoaBay - Ocoabay",
  "Kibay quantity": "Cantidad de KiBay", "Rosé quantity": "Cantidad de Rosé", "French Colombard quantity": "Cantidad de French Colombard",
  "Figs Jam quantity": "Cantidad de mermelada de higo", "Mango Jam quantity": "Cantidad de mermelada de mango",
  "Pitahaya Jam quantity": "Cantidad de mermelada de pitahaya", "Tamarind Jam quantity": "Cantidad de mermelada de tamarindo",
  "Organic Honey quantity": "Cantidad de miel orgánica", "Gift card quantity": "Cantidad de tarjetas de regalo",
  "OcoaBay Full Experience quantity": "Cantidad - Experiencia Completa", "OcoaBay Wine Tours experience quantity": "Cantidad - Tour de Vinos",

  // ---- product descriptions: wines
  "KiBay is a distinctive tropical wine crafted at Ocoa Bay, the Dominican Republic’s pioneering viticulture and tourism project. It embodies a unique Caribbean character, created from a blend of locally grown fruits.":
    "KiBay es un vino tropical único elaborado en Ocoa Bay, el proyecto pionero de viticultura y turismo de República Dominicana. Tiene un carácter caribeño inconfundible, creado a partir de una mezcla de frutas cultivadas localmente.",
  "KiBay captures the tropical essence of the Caribbean, reflecting the innovative spirit of Ocoa Bay with its bold and refreshing profile.":
    "KiBay captura la esencia tropical del Caribe y refleja el espíritu innovador de Ocoa Bay con un perfil intenso y refrescante.",
  "The bouquet is rich with aromatic notes of tropical fruits, predominantly mango and a zesty citrus aroma from the chinola, creating an inviting and aromatic experience.":
    "Su bouquet es rico en notas de frutas tropicales, sobre todo mango, con un aroma cítrico y vivo de la chinola, para una experiencia aromática y acogedora.",
  "KiBay offers a vibrant fusion of exotic flavors, prominently featuring ripe mango and passion fruit (chinola). The wine balances tropical sweetness with a hint of acidity, making it a refreshing choice for warm climates.":
    "KiBay ofrece una fusión vibrante de sabores exóticos, con mango maduro y chinola (maracuyá) como protagonistas. Equilibra el dulzor tropical con un toque de acidez, ideal para climas cálidos.",
  "Light to medium-bodied, KiBay has a smooth texture and a bright, crisp finish. It’s ideal for sipping by the beach or pairing with light meals.":
    "De cuerpo ligero a medio, KiBay tiene una textura suave y un final brillante y fresco. Ideal para disfrutar junto al mar o acompañar comidas ligeras.",
  "Ocoa Bay Rosé is crafted at Ocoa Bay, the Dominican Republic’s leading viticulture and tourism project. This rosé represents the refined winemaking expertise of the region.":
    "El Rosé de Ocoa Bay se elabora en Ocoa Bay, el principal proyecto de viticultura y turismo de República Dominicana. Este rosado representa la refinada experiencia vinícola de la región.",
  "Ocoa Bay Rosé highlights the quality of grape cultivation at Ocoa Bay, offering a sophisticated and refreshing taste that embodies the innovative spirit of the region.":
    "El Rosé de Ocoa Bay resalta la calidad del cultivo de uva en Ocoa Bay, con un sabor sofisticado y refrescante que refleja el espíritu innovador de la región.",
  "The wine features a bouquet of fresh grape aromas, with a hint of floral undertones, creating an inviting and pleasant sensory experience.":
    "El vino presenta un bouquet de aromas frescos de uva con sutiles notas florales, para una experiencia sensorial agradable y acogedora.",
  "Made exclusively from grapes, Ocoa Bay Rosé offers a clean and elegant profile with subtle berry notes and a refreshing finish. Its taste is characterized by a delicate balance of natural sweetness and crisp acidity.":
    "Elaborado exclusivamente con uvas, el Rosé de Ocoa Bay ofrece un perfil limpio y elegante, con sutiles notas de frutos rojos y un final refrescante. Su sabor se caracteriza por un delicado equilibrio entre el dulzor natural y una acidez fresca.",
  "Light to medium-bodied, Ocoa Bay Rosé has a smooth texture and a bright, crisp finish. It is versatile and pairs well with a variety of dishes or can be enjoyed on its own.":
    "De cuerpo ligero a medio, el Rosé de Ocoa Bay tiene una textura suave y un final brillante y fresco. Es versátil: combina con gran variedad de platos o se disfruta solo.",
  "OcoaBay’s red wine is crafted from premium grape varieties grown in the unique terroir of the Dominican Republic. The vineyard’s coastal environment, combined with meticulous winemaking practices, produces a wine that stands out with its vibrant character and complexity.":
    "El vino tinto de OcoaBay se elabora con variedades de uva premium cultivadas en el terroir único de República Dominicana. El entorno costero del viñedo, junto con una vinificación meticulosa, da un vino que destaca por su carácter vibrante y su complejidad.",
  "The wine delivers inviting aromas of ripe grapes, earthy undertones, and a gentle hint of spice, creating a harmonious bouquet.":
    "El vino ofrece aromas de uvas maduras, notas terrosas y un suave toque especiado, en un bouquet armonioso.",
  "This red wine offers rich, ripe grape flavors complemented by subtle notes of spice. The coastal breeze and sun-soaked conditions give the wine a balanced structure with a smooth finish.":
    "Este vino tinto ofrece sabores intensos de uva madura complementados con sutiles notas especiadas. La brisa costera y el sol le dan una estructura equilibrada y un final suave.",
  "Medium-bodied with soft tannins and a refreshing acidity, this wine strikes a perfect balance, making it versatile for pairing with a variety of meals or enjoying on its own.":
    "De cuerpo medio, con taninos suaves y una acidez refrescante, este vino logra un equilibrio perfecto: versátil para acompañar comidas o disfrutar solo.",
  "Is a white wine grape variety originally from France, specifically the Charente region. It is widely planted in California and other parts of the world due to its versatility and high yield.":
    "Es una variedad de uva blanca originaria de Francia, concretamente de la región de Charente. Se cultiva ampliamente en California y otras partes del mundo por su versatilidad y alto rendimiento.",
  ": The grape produces wines with fresh, fruity aromas, often dominated by apple, citrus, and floral notes.":
    ": La uva produce vinos de aromas frescos y frutales, a menudo dominados por manzana, cítricos y notas florales.",
  ": French Colombard wines typically feature bright, crisp flavors with high acidity. Common tasting notes include green apple, citrus, and pear, often with hints of melon and tropical fruits.":
    ": Los vinos French Colombard suelen tener sabores brillantes y frescos con alta acidez. Notas comunes: manzana verde, cítricos y pera, a menudo con toques de melón y frutas tropicales.",
  "French Colombard wines typically feature bright, crisp flavors with high acidity. Common tasting notes include green apple, citrus, and pear, often with hints of melon and tropical fruits.":
    "Los vinos French Colombard suelen tener sabores brillantes y frescos con alta acidez. Notas comunes: manzana verde, cítricos y pera, a menudo con toques de melón y frutas tropicales.",
  ": The wines are generally light to medium-bodied with a refreshing quality due to their high acidity.":
    ": Los vinos son generalmente de cuerpo ligero a medio, refrescantes gracias a su alta acidez.",

  // ---- product descriptions: jams, honey, gift card
  "Our Organic Fig Jam is a delightful blend of sun-ripened figs harvested at their peak of sweetness. Made with 100% organic ingredients, this jam captures the natural richness and texture of fresh figs without any artificial preservatives or additives. Perfect for spreading on toast, pairing with cheeses, or enhancing your favorite desserts, it’s a wholesome and delicious treat that brings a touch of pure, natural goodness to your table. Enjoy the authentic taste of nature in every spoonful.":
    "Nuestra mermelada orgánica de higo es una deliciosa mezcla de higos madurados al sol y cosechados en su punto de dulzor. Hecha con ingredientes 100% orgánicos, captura la riqueza y textura natural del higo fresco sin conservantes ni aditivos artificiales. Perfecta para untar en tostadas, acompañar quesos o realzar tus postres favoritos: un toque puro y natural para tu mesa. Disfruta el sabor auténtico de la naturaleza en cada cucharada.",
  "Experience the tropical sweetness of our Organic Mango Jam, made from the finest sun-ripened mangoes. Crafted with 100% organic ingredients, this jam is bursting with the rich, juicy flavor of fresh mangoes, offering a taste of the tropics in every bite. Free from artificial preservatives and additives, it’s perfect for spreading on toast, mixing into yogurt, or using as a glaze for meats and desserts. Enjoy a naturally delicious treat that’s as wholesome as it is flavorful.":
    "Descubre el dulzor tropical de nuestra mermelada orgánica de mango, hecha con los mejores mangos madurados al sol. Elaborada con ingredientes 100% orgánicos, está llena del sabor jugoso del mango fresco: el trópico en cada bocado. Sin conservantes ni aditivos artificiales, es perfecta para untar en tostadas, mezclar con yogur o glasear carnes y postres. Un placer natural, tan sano como sabroso.",
  "Indulge in the vibrant, exotic flavor of our Pitahaya Jam, made from fresh, organically grown pitahaya (dragon fruit). This unique jam captures the striking color and delicate sweetness of pitahaya, delivering a tropical twist to your breakfast and desserts. Rich in antioxidants and naturally free from preservatives and artificial additives, it’s a healthy and delicious choice. Spread it on toast, swirl it into yogurt, or use it as a topping for desserts—this jam adds a burst of color and flavor to every bite.":
    "Déjate llevar por el sabor vibrante y exótico de nuestra mermelada de pitahaya, hecha con pitahaya fresca de cultivo orgánico. Esta mermelada única captura el color intenso y el delicado dulzor de la pitahaya, dando un toque tropical a tus desayunos y postres. Rica en antioxidantes y sin conservantes ni aditivos artificiales, es una opción sana y deliciosa. Úntala en tostadas, mézclala con yogur o úsala sobre postres: color y sabor en cada bocado.",
  "Enjoy the rich, tangy flavor of our Tamarind Jam, made from organically grown tamarind fruit. This jam captures the bold, sweet-tart essence of tamarind, offering a distinctive taste that’s both refreshing and versatile. Perfect for spreading on toast, adding a zing to sauces, or pairing with cheeses, it’s a delightful way to bring a touch of exotic flavor to your meals. Made with natural ingredients and free from artificial preservatives, our Tamarind Jam is a wholesome, flavorful treat.":
    "Disfruta el sabor intenso y ácido de nuestra mermelada de tamarindo, hecha con tamarindo de cultivo orgánico. Captura la esencia agridulce del tamarindo con un sabor distintivo, refrescante y versátil. Perfecta para untar en tostadas, dar un toque especial a salsas o acompañar quesos. Hecha con ingredientes naturales y sin conservantes artificiales: un capricho sano y lleno de sabor.",
  "Savor the pure, natural sweetness of our Organic Honey, harvested from sustainably managed hives. This golden nectar is rich in flavor and nutrients, offering a delightful taste of nature’s bounty. Free from pesticides, chemicals, and additives, our honey is carefully extracted and minimally processed to preserve its natural enzymes and antioxidants. Perfect for sweetening tea, drizzling over pancakes, or adding to your favorite recipes, it’s a versatile and wholesome addition to your pantry. Enjoy the pure essence of nature in every drop.":
    "Saborea el dulzor puro y natural de nuestra miel orgánica, cosechada de colmenas manejadas de forma sostenible. Este néctar dorado es rico en sabor y nutrientes. Sin pesticidas, químicos ni aditivos, se extrae con cuidado y con un procesamiento mínimo para conservar sus enzimas y antioxidantes naturales. Perfecta para endulzar el té, acompañar panqueques o tus recetas favoritas. La esencia pura de la naturaleza en cada gota.",

  // ---- product descriptions: experiences
  "Vineyard Tour and OcoaWines Tasting Experience": "Tour del viñedo y cata de OcoaWines",
  "The OcoaBay Wine Tasting Room offers an exceptional experience for wine enthusiasts and visitors alike. Nestled in a picturesque location between the sea, mountains, and vineyards, this magical place provides a serene and inviting atmosphere where guests can explore and savor a selection of Tropical wines crafted from the finest grapes.":
    "La sala de cata de OcoaBay ofrece una experiencia excepcional para amantes del vino y visitantes. Ubicada en un lugar pintoresco entre el mar, las montañas y los viñedos, este lugar mágico brinda un ambiente sereno y acogedor para descubrir y saborear una selección de vinos tropicales elaborados con las mejores uvas.",
  "OcoaBay produces high-quality tropical wines in Azua, Dominican Republic, with vineyards yielding two harvests per year. The resort cultivates a variety of European and American grape strains, including the notable French Colombard variety. OcoaBay’s wine cellar and tasting room offer an exceptional wine-tasting experience, showcasing their wines’ unique flavors and quality. The resort aims to compete globally, leveraging the Caribbean climate and soil to produce distinctive, top-tier wines for wine enthusiasts and connoisseurs.":
    "OcoaBay produce vinos tropicales de alta calidad en Azua, República Dominicana, con viñedos que dan dos cosechas al año. Se cultivan variedades de uva europeas y americanas, entre ellas la destacada French Colombard. La bodega y la sala de cata ofrecen una experiencia excepcional que muestra el sabor y la calidad únicos de sus vinos. OcoaBay aspira a competir a nivel mundial, aprovechando el clima y el suelo del Caribe para producir vinos distintivos de primer nivel.",
  "Wine Tour Experience:": "Experiencia Tour de Vinos:", "Clubhouse Experience:": "Experiencia Club House:",
  "Wine Tour": "Tour de vinos", "Electric Cart Tour": "Tour en carrito eléctrico", "Guided Visit": "Visita guiada", "Welcome Drink": "Bebida de bienvenida",
  "Electric cart tour of the facilities, with a guided visit to the vineyards and winery.": "Recorrido en carrito eléctrico por las instalaciones, con visita guiada a los viñedos y la bodega.",
  "through the estate.": "por la finca.", "to the vineyards and winery.": "a los viñedos y la bodega.",
  "Tasting of OcoaWines and other organic products from the project.": "Cata de OcoaWines y otros productos orgánicos del proyecto.",
  "Duration of the Tour and Tasting: 90 minutes.": "Duración del tour y la cata: 90 minutos.", ": 90 minutes": ": 90 minutos",
  ": 10:30 a.m., 1:30 p.m., and 4:00 p.m.": ": 10:30 a. m., 1:30 p. m. y 4:00 p. m.",
  ": A guided tasting of our tropical OcoaWines varieties, paired with local cheeses, artisanal jams, and focaccia.":
    ": Cata guiada de nuestras variedades tropicales OcoaWines, con quesos locales, mermeladas artesanales y focaccia.",
  ": Start your visit with a complimentary welcome toast.": ": Comienza tu visita con un brindis de bienvenida de cortesía.",
  ": From 11:00 a.m. to 6:30 p.m.": ": De 11:00 a. m. a 6:30 p. m.",
  ": Savor regionally inspired, farm-to-table dishes crafted from fresh, locally sourced ingredients.":
    ": Saborea platos de la granja a la mesa, inspirados en la región y elaborados con ingredientes frescos y locales.",
  ": The beautifully designed pool serves as a central feature for relaxation and gatherings, offering a serene environment throughout the day and into the evening.":
    ": La piscina, de diseño espectacular, es el centro para relajarse y reunirse, con un ambiente sereno durante el día y hasta la noche.",
  ": The clubhouse features spaces designed for dining, lounging, and socializing, with both indoor seating and open-air terraces offering stunning views of the vineyard and surrounding landscapes.":
    ": El Club House tiene espacios para comer, descansar y compartir, con salones interiores y terrazas al aire libre con vistas impresionantes del viñedo y el paisaje.",
  "The Clubhouse Experience at Ocoa Bay provides the perfect blend of gourmet dining, relaxation, and scenic beauty. Here’s what guests can enjoy:":
    "La Experiencia Club House en Ocoa Bay combina a la perfección gastronomía gourmet, relax y paisajes. Esto es lo que puedes disfrutar:",
  "OcoaBay’s cuisine offers a delectable fusion of traditional Dominican flavors and contemporary culinary techniques. Fresh, locally-sourced ingredients are crafted into exquisite dishes that reflect the vibrant, tropical essence of the region. Each meal is a gourmet experience, designed to complement their fine wines and provide an unforgettable dining experience.":
    "La cocina de OcoaBay es una deliciosa fusión de sabores dominicanos tradicionales y técnicas culinarias contemporáneas. Ingredientes frescos y locales se transforman en platos exquisitos que reflejan la esencia tropical de la región. Cada comida es una experiencia gourmet pensada para acompañar nuestros vinos.",
  "BayaOnda Cuisine": "Cocina BayaOnda", "Restaurant, Bar, & Pool": "Restaurante, bar y piscina", "À la Carte Menu": "Menú a la carta",
  "Infinity Pool Access": "Acceso a la piscina infinita", "Access to the Pool and Clubhouse Facilities": "Acceso a la piscina y al Club House",
  "Access to the pool and Clubhouse facilities from 11:00 AM to 6:30 PM.": "Acceso a la piscina y al Club House de 11:00 a. m. a 6:30 p. m.",
  "Pool and Clubhouse access: From 11:00 AM to 6:30 PM.": "Acceso a la piscina y al Club House: de 11:00 a. m. a 6:30 p. m.",
  "Three-Course Organic Menu": "Menú orgánico de tres tiempos",
  "Welcome toast and a three-course organic menu (choice per person).": "Brindis de bienvenida y menú orgánico de tres tiempos (a elegir por persona).",
  "No entrance fee is required.": "No se cobra entrada.", "Suggested Consumption Value:": "Consumo sugerido:",
  "USD $55 (NOTE: This amount is purely informational and non-binding).": "USD $55 (NOTA: este monto es solo informativo, no obligatorio).",
  "The suggested consumption is optional, not mandatory.": "El consumo sugerido es opcional, no obligatorio. No hay consumo mínimo.",
  "AI Customer Service Assistant:": "Asistente virtual de atención al cliente:",
  "Name:": "Nombre:", "Email:": "Correo:",

  // ---- cart / checkout / confirmation / account
  "Cart": "Carrito", "Cart – OcoaBay": "Carrito – OcoaBay", "Your Cart": "Tu carrito", "Your cart is empty": "Tu carrito está vacío",
  "Continue Shopping": "Seguir comprando", "Return to Shop": "Volver a la tienda",
  "Checkout": "Finalizar compra", "Checkout – OcoaBay": "Finalizar compra – OcoaBay", "Contact & shipping": "Contacto y envío",
  "Delivery or pickup *": "Envío o recogida *", "Home delivery": "Envío a domicilio",
  "Home delivery · US$5 in the Distrito Nacional": "Envío a domicilio · US$5 en el Distrito Nacional",
  "The US$5 delivery fee covers the Distrito Nacional (Santo Domingo) only.": "El envío de US$5 aplica solo dentro del Distrito Nacional (Santo Domingo).",
  "Other provinces have an additional cost (sent by Metro Pac or bus); we'll confirm it with you before shipping.": "Para otras provincias hay un costo adicional (envío por Metro Pac o guagua) que te confirmaremos antes de enviar.",
  "Pickup in Santo Domingo (Evaristo Morales) · free": "Recoger en Santo Domingo (Evaristo Morales) · gratis",
  "Pickup at the OcoaBay winery · free": "Recoger en la bodega OcoaBay · gratis",
  "Contact: Wilkin, +1 (829) 295-7513": "Contacto: Wilkin, +1 (829) 295-7513",
  "We'll let you know when your order is ready for pickup.": "Te avisaremos cuando tu pedido esté listo para recoger.",
  "Coordinate your pickup by WhatsApp: +1 (809) 866-1007": "Coordina la recogida por WhatsApp: +1 (809) 866-1007",
  "Address *": "Dirección *",
  "Full name *": "Nombre completo *", "Email *": "Correo electrónico *", "Email": "Correo electrónico", "Phone": "Teléfono",
  "City": "Ciudad", "Phone / WhatsApp *": "Teléfono / WhatsApp *", "Country": "País", "Order notes (optional)": "Notas del pedido (opcional)", "Order summary": "Resumen del pedido",
  "Place order": "Realizar pedido", "Secure card payment by Stripe. Enter your details, then pay by card.": "Pago seguro con tarjeta a través de Stripe. Ingresa tus datos y luego paga con tarjeta.",
  "Order Confirmation – OcoaBay": "Confirmación del pedido – OcoaBay", "My Account": "Mi cuenta", "My Account – OcoaBay": "Mi cuenta – OcoaBay",

  // ---- privacy policy
  "OcoaBay Community Engagement | Building Connections": "OcoaBay | Política de privacidad y términos",
  "At OcoaBay, we prioritize your privacy and safeguard your personal information. We do not sell or rent personal data to third parties for marketing or promotional purposes.":
    "En OcoaBay priorizamos tu privacidad y protegemos tu información personal. No vendemos ni alquilamos datos personales a terceros con fines de marketing o promoción.",
  "Information We Collect": "Información que recopilamos", "We may gather the following personal details from you:": "Podemos recopilar los siguientes datos personales:",
  "Contact Details:": "Datos de contacto:", "Including name, phone number, email address, and mailing address.": "Incluye nombre, teléfono, correo electrónico y dirección postal.",
  "Payment Information:": "Información de pago:", "Credit card details necessary for secure payment processing.": "Datos de tarjeta necesarios para procesar pagos de forma segura.",
  "How We Collect Information": "Cómo recopilamos la información", "Website Forms:": "Formularios del sitio web:",
  "When you complete a form on our website.": "Cuando completas un formulario en nuestro sitio web.", "Phone Communications:": "Comunicaciones telefónicas:",
  "When you call us to schedule services or inquire about our offerings.": "Cuando nos llamas para reservar servicios o consultar nuestra oferta.",
  "In-Person Transactions:": "Transacciones en persona:", "When you provide information at the point of sale or service.": "Cuando proporcionas información en el punto de venta o de servicio.",
  "When you message us on our website, WhatsApp, or Instagram, your message and basic contact details (such as your name and messaging ID) are processed to generate a helpful reply and may be stored to keep track of your conversation. This processing is handled using the following service providers, strictly to provide you with the assistant: Anthropic (generates the reply text), Neon (secure database storage), Cloudflare (hosting), and Brevo (email delivery, e.g. for booking confirmations or when our staff need a copy of the conversation). We do not use this data for advertising or share it with any other party.":
    "Cuando nos escribes en nuestro sitio web, WhatsApp o Instagram, tu mensaje y tus datos básicos de contacto (como tu nombre e ID de mensajería) se procesan para generar una respuesta útil y pueden guardarse para dar seguimiento a la conversación. Este procesamiento se realiza con los siguientes proveedores, únicamente para ofrecerte el asistente: Anthropic (genera el texto de la respuesta), Neon (almacenamiento seguro de datos), Cloudflare (alojamiento) y Brevo (envío de correos, por ejemplo confirmaciones de reserva o cuando nuestro equipo necesita una copia de la conversación). No usamos estos datos para publicidad ni los compartimos con nadie más.",
  "Privacy and Information Sharing": "Privacidad e intercambio de información",
  "Your privacy is our priority. We do not share your personal information with third parties for marketing or promotional purposes. We only share your information under specific conditions:":
    "Tu privacidad es nuestra prioridad. No compartimos tu información personal con terceros con fines de marketing o promoción. Solo la compartimos en condiciones específicas:",
  "Internal Operations:": "Operaciones internas:",
  "Your personal information may be shared within our network of affiliated companies, contractors, and agents to ensure seamless delivery of the services you have agreed to.":
    "Tu información personal puede compartirse dentro de nuestra red de empresas afiliadas, contratistas y agentes para prestar sin contratiempos los servicios que has contratado.",
  "Payment Processing:": "Procesamiento de pagos:", "Your credit card transactions are securely handled by trusted payment processors.": "Tus pagos con tarjeta los procesan de forma segura procesadores de pago de confianza.",
  "Credit card transactions are securely managed through trusted payment processors.": "Los pagos con tarjeta se gestionan de forma segura a través de procesadores de pago de confianza.",
  "Mobile Opt-in and Consent:": "Consentimiento para comunicaciones móviles:",
  "Your mobile opt-in data remains strictly confidential and is never shared for any reason. Any mention of information sharing in this policy explicitly excludes mobile opt-in data.":
    "Tus datos de consentimiento móvil son estrictamente confidenciales y nunca se comparten por ningún motivo. Toda mención a compartir información en esta política excluye expresamente esos datos.",
  "Any mobile opt-in data remains strictly confidential and is excluded from all forms of information sharing.": "Los datos de consentimiento móvil son estrictamente confidenciales y quedan excluidos de cualquier intercambio de información.",
  "Information Sharing and Privacy Commitment": "Intercambio de información y compromiso de privacidad",
  "We may share your information in the normal course of business under specific circumstances:": "Podemos compartir tu información en el curso normal del negocio en circunstancias específicas:",
  "Trusted Service Providers:": "Proveedores de confianza:",
  "We may engage select business partners to assist with technical support, data analysis, customer service, and secure credit card processing. These providers may require access to your information but are strictly prohibited from using it for any other purpose.":
    "Podemos contar con socios seleccionados para soporte técnico, análisis de datos, atención al cliente y procesamiento seguro de tarjetas. Estos proveedores pueden necesitar acceso a tu información, pero tienen estrictamente prohibido usarla para cualquier otro fin.",
  "Customer Data Protection:": "Protección de datos del cliente:",
  "We pledge never to transfer consumer data to external organizations under any circumstances, unless we receive explicit consumer consent.":
    "Nos comprometemos a no transferir nunca datos de clientes a organizaciones externas bajo ninguna circunstancia, salvo consentimiento explícito del cliente.",
  "We pledge never to transfer consumer data to external organizations under any circumstances—even with consent.":
    "Nos comprometemos a no transferir nunca datos de clientes a organizaciones externas bajo ninguna circunstancia, ni siquiera con consentimiento.",
  "Privacy Commitment:": "Compromiso de privacidad:", "Our Commitment:": "Nuestro compromiso:",
  "Personal data is never shared with third parties for marketing or promotional efforts.": "Los datos personales nunca se comparten con terceros para marketing o promoción.",
  "Your information will never be shared with third parties for marketing or promotional efforts.": "Tu información nunca se compartirá con terceros para marketing o promoción.",
  "Our commitment to privacy ensures that your information is handled with extreme security and care.": "Nuestro compromiso con la privacidad garantiza que tu información se maneje con la máxima seguridad y cuidado.",
  "Opting Out of Communications": "Darse de baja de las comunicaciones", "You may opt out of receiving non-essential communications from us by:": "Puedes dejar de recibir comunicaciones no esenciales:",
  "Replying “STOP” or “UNSUBSCRIBE” to any text or email communications.": "Respondiendo “STOP” o “UNSUBSCRIBE” a cualquier mensaje de texto o correo.",
  "Clicking the “Unsubscribe” link provided in our emails.": "Haciendo clic en el enlace “Darse de baja” de nuestros correos.",
  "Requesting Deletion of Your Data": "Solicitar la eliminación de tus datos",
  "To request that we delete the personal data we hold about you — including any chat, WhatsApp, or Instagram conversation history — please email us at":
    "Para solicitar que eliminemos los datos personales que tenemos sobre ti, incluido el historial de conversaciones por chat, WhatsApp o Instagram, escríbenos a",
  "with your request. We will confirm and complete the deletion within a reasonable time.": "con tu solicitud. Confirmaremos y completaremos la eliminación en un plazo razonable.",
  "Changes to This Privacy Policy": "Cambios en esta política de privacidad",
  "We may update this Privacy Policy from time to time. Any changes will be posted on our website with the updated effective date. We encourage you to review this policy periodically to stay informed about how we are protecting your information.":
    "Podemos actualizar esta política de privacidad ocasionalmente. Los cambios se publicarán en nuestro sitio web con la nueva fecha de vigencia. Te recomendamos revisarla periódicamente para saber cómo protegemos tu información.",
  "Thank you for trusting OcoaBay. If you have any questions or concerns, please do not hesitate to contact us.": "Gracias por confiar en OcoaBay. Si tienes preguntas o inquietudes, no dudes en contactarnos.",
  "Contact us directly using the information below.": "Contáctanos directamente con la información a continuación.",

  // ---- terms of use
  "1. Agreement to Terms": "1. Aceptación de los términos",
  "By using the services provided by OcoaBay, you agree to comply with and be bound by these Terms and Conditions.": "Al usar los servicios de OcoaBay, aceptas cumplir y quedar obligado por estos Términos y Condiciones.",
  "2. Services Provided": "2. Servicios ofrecidos", "OcoaBay sells wines, jams, and in-person experiences at our physical location.": "OcoaBay vende vinos, mermeladas y experiencias presenciales en nuestra ubicación física.",
  "3. In-Person Pricing and Payments": "3. Precios y pagos presenciales", "We accept cash, check, and credit card payments.": "Aceptamos pagos en efectivo, cheque y tarjeta de crédito.",
  "4. Online pricing and Payments": "4. Precios y pagos en línea", "Prices for services will be provided on the online store.": "Los precios de los servicios se indican en la tienda en línea.",
  "Prices for services will be paid upfront.": "Los servicios se pagan por adelantado.", "We accept credit and debit card payments, processed securely by Stripe.": "Aceptamos pagos con tarjeta de crédito y débito, procesados de forma segura por Stripe.",
  "100% of payment is due up front upon digital checkout of products or services.": "El 100% del pago se realiza por adelantado al finalizar la compra en línea de productos o servicios.",
  "5. Cancellation Policy": "5. Política de cancelación",
  "Experiences and tours (Wine Tour, Full Experience):": "Experiencias y tours (Tour de Vinos, Experiencia Completa):",
  "You may cancel your reservation at any time up until 9:00am (Dominican Republic time) on the day of your excursion and receive an automatic, no-questions-asked full refund to your original payment method.":
    "Puedes cancelar tu reserva en cualquier momento hasta las 9:00 a. m. (hora de República Dominicana) del día de tu excursión y recibir un reembolso completo, automático y sin preguntas, a tu método de pago original.",
  "Cancellations made after 9:00am (Dominican Republic time) on the day of the excursion are accepted but are not eligible for a refund.":
    "Las cancelaciones después de las 9:00 a. m. (hora de República Dominicana) del día de la excursión se aceptan, pero no tienen reembolso.",
  "You may reschedule your reservation free of charge up to 72 hours before your scheduled date and time.": "Puedes cambiar la fecha de tu reserva sin costo hasta 72 horas antes de la fecha y hora programadas.",
  "Online store orders (wine, jams, and other products):": "Pedidos de la tienda en línea (vino, mermeladas y otros productos):",
  "Orders may be cancelled at any time before the order has shipped.": "Los pedidos pueden cancelarse en cualquier momento antes de su envío.",
  "Once an order has shipped, it cannot be cancelled.": "Una vez enviado, el pedido no puede cancelarse.",
  "Refunds for experiences and tours are governed by the Cancellation Policy in Section 5 above.": "Los reembolsos de experiencias y tours se rigen por la Política de cancelación de la Sección 5.",
  "6. Liability Disclaimer": "6. Exención de responsabilidad", "OcoaBay is not responsible for any damage caused by unforeseen circumstances.": "OcoaBay no se hace responsable de daños causados por circunstancias imprevistas.",
  "7. Warranties and Guarantees": "7. Garantías", "We guarantee our work to be performed professionally and in accordance with industry standards.": "Garantizamos que nuestro trabajo se realiza de forma profesional y conforme a los estándares del sector.",
  "No additional warranties, expressed or implied, are provided unless specified in writing.": "No se ofrecen garantías adicionales, expresas o implícitas, salvo que se indiquen por escrito.",
  "8. Governing Law": "8. Ley aplicable",
  "These Terms and Conditions shall be governed by and construed in accordance with the laws of the state in which our business operates.": "Estos Términos y Condiciones se rigen e interpretan de acuerdo con las leyes del lugar donde opera nuestro negocio.",
  "9. Contact Information": "9. Información de contacto",
  "If you have any questions regarding these Terms and Conditions, please contact us using the methods listed in our Privacy Policy.": "Si tienes preguntas sobre estos Términos y Condiciones, contáctanos por los medios indicados en nuestra Política de privacidad.",
  "Welcome to the OcoaBay website. These terms and conditions outline the rules and regulations for the use of OcoaBay. OcoaBay is located at: Bahia de Ocoa, Km 6 1/2 Hatillo, Azua 71003, Dominican Republic.":
    "Bienvenido al sitio web de OcoaBay. Estos términos y condiciones establecen las normas de uso de OcoaBay. OcoaBay está ubicado en: Bahía de Ocoa, Km 6 1/2 Hatillo, Azua 71003, República Dominicana.",
  "By accessing this website, we assume you accept these terms and conditions in full.": "Al acceder a este sitio web, entendemos que aceptas estos términos y condiciones en su totalidad.",
  "The following terminology applies to these Terms and Conditions, Privacy Statement and Disclaimer Notice and any or all Agreements: Client, You and Your refers to you, the person accessing this website and accepting the Company’s terms and conditions. The Company, Ourselves, We, Our and Us, refers to our Company. Party, Parties, or Us, refers to both the Client and ourselves, or either the Client or ourselves.":
    "La siguiente terminología se aplica a estos Términos y Condiciones, la Declaración de privacidad, el Aviso de exención de responsabilidad y cualquier acuerdo: Cliente, Usted y Su se refieren a ti, la persona que accede a este sitio web y acepta los términos de la Empresa. La Empresa, Nosotros y Nuestro se refieren a nuestra Empresa. Parte, Partes o Nosotros se refiere tanto al Cliente como a nosotros, o a cualquiera de ellos.",
  "All terms refer to the offer, acceptance and consideration of payment necessary to undertake the process of our assistance to the Client in the most appropriate manner, whether by formal meetings of a fixed duration, or any other means, for the express purpose of meeting the Client’s needs in respect of provision of the Company’s stated services/products, in accordance with and subject to, the prevailing laws of the Dominican Republic.":
    "Todos los términos se refieren a la oferta, aceptación y contraprestación del pago necesarias para prestar nuestra asistencia al Cliente de la manera más adecuada, ya sea mediante reuniones formales de duración determinada o por cualquier otro medio, con el propósito expreso de satisfacer las necesidades del Cliente en cuanto a los servicios/productos de la Empresa, de acuerdo con y sujeto a las leyes vigentes de la República Dominicana.",
  "Any use of the above terminology or other words in the singular, plural, capitalisation and/or he/she or they, are taken as interchangeable and therefore as referring to the same.":
    "Cualquier uso de la terminología anterior u otras palabras en singular, plural, mayúsculas y/o él/ella o ellos se considera intercambiable y, por tanto, referido a lo mismo.",
  "Cookies": "Cookies",
  "We employ the use of cookies. By using OcoaBay’s website you consent to the use of cookies in accordance with the OcoaBay privacy policy. Most of the modern day interactive websites use cookies to enable us to retrieve user details for each visit. Cookies are used in some areas of our site to enable the functionality of this area and ease of use for those people visiting. Some of our affiliate / advertising partners may also use cookies.":
    "Usamos cookies. Al usar el sitio web de OcoaBay aceptas el uso de cookies de acuerdo con la política de privacidad de OcoaBay. La mayoría de los sitios web interactivos usan cookies para recuperar los datos del usuario en cada visita. Usamos cookies en algunas áreas del sitio para que funcionen correctamente y sean más fáciles de usar. Algunos de nuestros socios afiliados o publicitarios también pueden usar cookies.",
  "License": "Licencia",
  "Unless otherwise stated, OcoaBay and/or its licensors own the intellectual property rights for all material on OcoaBay.": "Salvo que se indique lo contrario, OcoaBay y/o sus licenciantes son titulares de los derechos de propiedad intelectual de todo el material de OcoaBay.",
  "All intellectual property rights are reserved. You may view and/or print pages from www.ocoabay.com for your own personal use subject to restrictions set in these terms and conditions.":
    "Todos los derechos de propiedad intelectual están reservados. Puedes ver y/o imprimir páginas de www.ocoabay.com para tu uso personal, con las restricciones de estos términos y condiciones.",
  "You must not:": "No debes:", "Republish material from": "Republicar material de", "Sell, rent or sub-license material from": "Vender, alquilar o sublicenciar material de",
  "Reproduce, duplicate or copy material from": "Reproducir, duplicar o copiar material de",
  "Redistribute content from OcoaBay (unless content is specifically made for redistribution).": "Redistribuir contenido de OcoaBay (salvo que esté hecho específicamente para redistribuirse).",
  "Disclaimer": "Exención de responsabilidad",
  "To the maximum extent permitted by applicable law, we exclude all representations, warranties and conditions relating to our website and the use of this website (including, without limitation, any warranties implied by law in respect of satisfactory quality, fitness for purpose and/or the use of reasonable care and skill).":
    "En la máxima medida permitida por la ley aplicable, excluimos todas las declaraciones, garantías y condiciones relativas a nuestro sitio web y su uso (incluidas, entre otras, las garantías implícitas por ley de calidad satisfactoria, idoneidad para un fin y/o uso de un cuidado y habilidad razonables).",
  "Nothing in this disclaimer will:": "Nada en esta exención de responsabilidad:",
  "Limit or exclude our or your liability for death or personal injury resulting from negligence.": "Limitará o excluirá nuestra o tu responsabilidad por muerte o lesiones personales causadas por negligencia.",
  "Limit or exclude our or your liability for fraud or fraudulent misrepresentation.": "Limitará o excluirá nuestra o tu responsabilidad por fraude o declaración fraudulenta.",
  "Limit any of our or your liabilities in any way that is not permitted under applicable law.": "Limitará nuestras o tus responsabilidades de una forma no permitida por la ley aplicable.",
  "Or exclude any of our or your liabilities that may not be excluded under applicable law.": "Ni excluirá nuestras o tus responsabilidades que no puedan excluirse según la ley aplicable.",
  "The limitations and exclusions of liability set out in this Section and elsewhere in this disclaimer:": "Las limitaciones y exclusiones de responsabilidad de esta sección y del resto de esta exención:",
  "Are subject to the preceding paragraph; and": "Están sujetas al párrafo anterior; y",
  "Govern all liabilities arising under the disclaimer or in relation to the subject matter of this disclaimer, including liabilities that arise in contract, tort (including negligence) and for breach of statutory duty.":
    "Rigen todas las responsabilidades derivadas de esta exención o relacionadas con su objeto, incluidas las contractuales, extracontractuales (incluida la negligencia) y por incumplimiento de obligaciones legales.",
  "To the extent that the website and the information and services on the website are provided free of charge, we will not be liable for any loss or damage of any nature.":
    "En la medida en que el sitio web y su información y servicios se ofrecen gratuitamente, no seremos responsables de pérdidas o daños de ninguna naturaleza.",
};

// The other direction, for the few texts the old site left in Spanish on the shared (English) pages.
export const EN = {
  "Esto es una tarjeta regalo. Tras la compra, recibirá un correo electrónico con la tarjeta regalo e instrucciones sobre cómo usarla. La tarjeta se puede utilizar como pago para cualquiera de nuestros productos.":
    "This is a gift card. After purchase you'll receive an email with the gift card and instructions on how to use it. The card can be used to pay for any of our products.",
};

// Visitor language: ?lang= wins, then the ocoa_lang cookie. Used by APIs that answer shared pages.
export function langFromRequest(request) {
  const q = new URL(request.url).searchParams.get("lang");
  if (q === "es" || q === "en") return q;
  const m = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)ocoa_lang=(es|en)/);
  return m ? m[1] : "es";
}

// Attributes (placeholder / aria-label / submit values). Exact match on the trimmed value.
export const ES_ATTR = {
  "Delivery instructions, etc.": "Instrucciones de entrega, etc.", "Stay up to date": "Mantente informado",
  "Menu": "Menú", "Menu Toggle": "Abrir menú", "Product quantity": "Cantidad", "Share": "Compartir",
  "Close (Esc)": "Cerrar (Esc)", "Next (arrow right)": "Siguiente", "Previous (arrow left)": "Anterior",
  "Toggle fullscreen": "Pantalla completa", "Zoom in/out": "Acercar/alejar", "Full screen image": "Imagen a pantalla completa",
  "Submit": "Suscribirse", "Newsletter Ocoabay": "Boletín Ocoabay",
  "Dominican Republic": "República Dominicana", // checkout country field (pricing.js accepts both)
};
// "Add to cart: “X”" / "Read more about “X”" aria-labels.
export function attrEs(v) {
  if (ES_ATTR[v]) return ES_ATTR[v];
  let m = v.match(/^Add to cart: “(.+)”$/); if (m) return `Añadir al carrito: “${ES[m[1]] || m[1]}”`;
  m = v.match(/^Read more about “(.+)”$/); if (m) return `Más información sobre “${ES[m[1]] || m[1]}”`;
  return null;
}

// Cart lines / order emails: product name in the customer's language.
export const productName = (name, lang) => (lang === "es" && ES[name]) || name;
export const localizeLines = (lines, lang) => (lines || []).map((l) => ({ ...l, name: productName(l.name, lang) }));

// Spanish <-> English page pairs (first path segment). Pages not listed exist once (shared) and follow
// the visitor's saved language. Worker-rendered pages (blog, landings) handle their own alternates.
export const PAIRS = [
  ["/inicio/", "/"], ["/mision/", "/our-legacy/"], ["/vino/", "/wine/"], ["/experiencias/", "/experiences/"],
  ["/evento/", "/events/"], ["/residencias/", "/residences/"], ["/reservacion/", "/reservation/"], ["/contacto/", "/contact-us/"],
  ["/fundadores/", "/founders/"], ["/sostenibilidad/", "/sustainability/"], ["/comunidad/", "/community/"], ["/media-spa/", "/media/"],
  ["/documental/", "/documentary/"], ["/experiencia-completa/", "/full-ocoabay-experience/"], ["/tour-de-vinos-cata/", "/wine-tour-tasting/"],
  ["/playa-y-piscina/", "/beachandpool/"], ["/gastronomia/", "/gastronomy/"], ["/jardin/", "/garden/"], ["/bienestar/", "/wellness/"],
  ["/blog/", "/en/blog/"], ["/regalos-corporativos/", "/en/corporate-gifts/"], ["/eventos-corporativos/", "/en/corporate-events/"],
  ["/sesiones-de-fotos/", "/en/photo-sessions/"],
];
export const ES_TO_EN = Object.fromEntries(PAIRS);
export const EN_TO_ES = Object.fromEntries(PAIRS.map(([es, en]) => [en, es]));
