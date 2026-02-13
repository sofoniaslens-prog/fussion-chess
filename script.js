import { createClient } from 'https://esm.sh/@supabase/supabase-js'

const SUPABASE_URL = 'https://qpwthpwwtvyhqjobthij.supabase.co'
const SUPABASE_KEY = 'sb_publishable_hRR54oUMFN86bZDu3FUslQ_CBPgr1O1'
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

let carrito = [];
let todosLosProductos = [];
let productoTemporal = null;

async function inicializar() {
    const { data: productos, error: errP } = await supabase.from('productos').select('*');
    if (errP) console.error(errP);
    todosLosProductos = productos || [];
    await cargarCategoriasDinamicas();
}

async function cargarCategoriasDinamicas() {
    const { data: categorias, error } = await supabase.from('categorias').select('*').eq('visible', true).order('orden', { ascending: true });
    if (error) return;
    const contenedor = document.getElementById('vista-categorias');
    contenedor.innerHTML = "";
    categorias.forEach(cat => {
        const div = document.createElement('div');
        div.className = 'card-cat';
        div.onclick = () => filtrarPor(cat.nombre);
        div.innerHTML = `<div class="img-container"><img src="${cat.imagen_url || 'imagenes/default-cat.jpg'}"></div><h3>${cat.nombre}</h3>`;
        contenedor.appendChild(div);
    });
}

window.filtrarPor = (categoriaNombre) => {
    const busqueda = categoriaNombre.toLowerCase().replace(/s$/, "");
    const productosFiltrados = todosLosProductos.filter(p => p.categoria && p.categoria.toLowerCase().includes(busqueda));
    const contenedor = document.getElementById('lista-productos');
    contenedor.innerHTML = "";
    document.getElementById('vista-categorias').style.display = 'none';
    document.getElementById('vista-productos').style.display = 'block';
    document.getElementById('btn-regresar').style.display = 'block';

    productosFiltrados.forEach(p => {
        const card = document.createElement('div');
        card.className = `product-card ${!p.disponible ? 'agotado' : ''}`;
        card.innerHTML = `
            <div class="img-wrapper">
                <img src="${p.imagen}" onclick="ampliarImagen('${p.imagen}')">
                <button class="btn-add" onclick="verificarTipoProducto('${p.nombre}', ${p.precio}, '${p.categoria}')">${!p.disponible ? '∅' : '+'}</button>
            </div>
            <div class="product-info">
                <h3>${p.nombre}</h3>
                <p>${p.descripcion || ''}</p>
                <b>$${p.precio.toLocaleString()}</b>
            </div>
        `;
        contenedor.appendChild(card);
    });
};

window.verificarTipoProducto = (nombre, precio, categoria) => {
    if (categoria.toLowerCase().includes('bebida')) {
        carrito.push({ nombre, precio });
        actualizarCarrito();
    } else {
        abrirSeleccionExtras(nombre, precio);
    }
};

window.abrirSeleccionExtras = (nombre, precio) => {
    productoTemporal = { nombre, precio };
    document.getElementById('extra-product-title').innerText = nombre;
    const listaSalsas = document.getElementById('lista-salsas');
    const listaAdiciones = document.getElementById('lista-adiciones');
    listaSalsas.innerHTML = ""; listaAdiciones.innerHTML = "";

    todosLosProductos.filter(p => p.categoria.toLowerCase() === 'salsa').forEach(ex => {
        listaSalsas.innerHTML += `<div class="check-item"><input type="checkbox" class="extra-check" data-nombre="${ex.nombre}" data-precio="${ex.precio}"><span>${ex.nombre}</span></div>`;
    });
    todosLosProductos.filter(p => p.categoria.toLowerCase() === 'adicion').forEach(ex => {
        listaAdiciones.innerHTML += `<div class="check-item"><input type="checkbox" class="extra-check" data-nombre="${ex.nombre}" data-precio="${ex.precio}"><span>${ex.nombre} (+$${ex.precio})</span></div>`;
    });
    document.getElementById('modal-extras').style.display = 'flex';
};

window.confirmarExtras = () => {
    const checks = document.querySelectorAll('.extra-check:checked');
    let nombreFinal = productoTemporal.nombre;
    let precioFinal = productoTemporal.precio;
    let notas = [];
    checks.forEach(c => {
        precioFinal += parseFloat(c.getAttribute('data-precio'));
        notas.push(c.getAttribute('data-nombre'));
    });
    if(notas.length > 0) nombreFinal += ` [${notas.join(', ')}]`;
    carrito.push({ nombre: nombreFinal, precio: precioFinal });
    actualizarCarrito();
    cerrarModales();
};

function actualizarCarrito() {
    const cartBar = document.getElementById('cart-bar');
    document.getElementById('cart-count').innerText = carrito.length;
    const total = carrito.reduce((s, i) => s + i.precio, 0);
    document.getElementById('cart-total').innerText = `$${total.toLocaleString()}`;
    cartBar.style.display = carrito.length > 0 ? 'flex' : 'none';
}

window.irAEnvio = () => {
    if (carrito.length === 0) return;
    cerrarModales();
    document.getElementById('modal-envio').style.display = 'flex';
};

window.abrirCarrito = () => {
    cerrarModales();
    const lista = document.getElementById('carrito-items');
    lista.innerHTML = "";
    carrito.forEach((item, index) => {
        lista.innerHTML += `<div style="display:flex; justify-content:space-between; margin-bottom:10px;"><span>${item.nombre}</span><b>$${item.precio.toLocaleString()} <button onclick="quitarDelPedido(${index})" style="color:red; border:none; background:none;">✕</button></b></div>`;
    });
    document.getElementById('modal-total').innerText = `$${carrito.reduce((s, i) => s + i.precio, 0).toLocaleString()}`;
    document.getElementById('modal-carrito').style.display = 'flex';
};

window.quitarDelPedido = (index) => {
    carrito.splice(index, 1);
    actualizarCarrito();
    if (carrito.length > 0) abrirCarrito(); else cerrarModales();
};

window.cerrarModales = () => document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');

window.finalizarPedidoWA = () => {
    const nombre = document.getElementById('envio-nombre').value;
    const dir = document.getElementById('envio-dir').value;
    const tel = document.getElementById('envio-tel').value;
    if(!nombre || !dir || !tel) return alert("Completa los datos");
    let resumen = `*PEDIDO FUSSION CHEES´S*\n`;
    carrito.forEach(i => resumen += `- ${i.nombre} ($${i.precio})\n`);
    resumen += `\n*TOTAL: $${carrito.reduce((s,i) => s + i.precio, 0).toLocaleString()}*`;
    window.open(`https://wa.me/573158080584?text=${encodeURIComponent(resumen)}`);
};

window.mostrarCategorias = () => {
    document.getElementById('vista-categorias').style.display = 'grid';
    document.getElementById('vista-productos').style.display = 'none';
    document.getElementById('btn-regresar').style.display = 'none';
};

window.ampliarImagen = (url) => { document.getElementById('img-ampliada').src = url; document.getElementById('modal-imagen').style.display = 'flex'; };
window.cerrarImagen = () => document.getElementById('modal-imagen').style.display = 'none';

inicializar();