import { createClient } from 'https://esm.sh/@supabase/supabase-js'

const SUPABASE_URL = 'https://qpwthpwwtvyhqjobthij.supabase.co'
const SUPABASE_KEY = 'sb_publishable_hRR54oUMFN86bZDu3FUslQ_CBPgr1O1'
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

async function cargarMenu() {
    const { data: productos, error } = await supabase.from('productos').select('*');
    
    if (error) {
        console.error("Error cargando:", error);
        return;
    }

    const contenedor = document.getElementById('lista-productos');
    contenedor.innerHTML = ""; // Limpiamos el cargando...

    // Definimos el orden de tus 5 secciones de menú
    const categorias = ['hamburguesa', 'perro', 'papas', 'parrilla', 'bebida'];

    categorias.forEach(cat => {
        // Filtramos solo los productos de esta categoría
        const items = productos.filter(p => p.categoria === cat);

        // Si hay productos en esta categoría, creamos la sección
        if (items.length > 0) {
            const seccion = document.createElement('div');
            seccion.innerHTML = `
                <h2 style="background: #e63946; color: white; padding: 10px; margin-top: 20px; border-radius: 5px; text-transform: uppercase; font-size: 1.2rem;">
                    ${cat}s
                </h2>
                <div id="contenedor-${cat}"></div>
            `;
            contenedor.appendChild(seccion);

            const listaCat = document.getElementById(`contenedor-${cat}`);
            
            items.forEach(p => {
                listaCat.innerHTML += `
                    <div class="product-card">
                        <img src="${p.imagen}" alt="${p.nombre}">
                        <div class="product-info">
                            <h3>${p.nombre}</h3>
                            <p>${p.descripcion}</p>
                            <b>$${p.precio.toLocaleString()}</b>
                        </div>
                        <button class="btn-add" onclick="agregarAlPedido('${p.nombre}', ${p.precio})">+</button>
                    </div>
                `;
            });
        }
    });
}

// Función para el carrito (WhatsApp)
window.agregarAlPedido = (nombre, precio) => {
    alert(`Añadido: ${nombre} por $${precio}`);
    // Aquí luego sumaremos los totales para el mensaje de WhatsApp
}

cargarMenu();