import { createClient } from 'https://esm.sh/@supabase/supabase-js'

const SUPABASE_URL = 'https://qpwthpwwtvyhqjobthij.supabase.co'
const SUPABASE_KEY = 'sb_publishable_hRR54oUMFN86bZDu3FUslQ_CBPgr1O1'
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

let editandoId = null;
let editandoCatId = null;
// Variable para guardar qué acordeones están abiertos
let categoriasAbiertas = new Set();

// --- SEGURIDAD: VERIFICAR SESIÓN ---
async function verificarAcceso() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
        window.location.href = 'login.html';
    }
}
verificarAcceso();

// --- CERRAR SESIÓN ---
window.cerrarSesion = async () => {
    await supabase.auth.signOut();
    window.location.href = 'login.html';
};

// =========================================
// 📂 GESTIÓN DE CATEGORÍAS
// =========================================

async function cargarCategoriasAdmin() {
    const { data: cats, error } = await supabase
        .from('categorias')
        .select('*')
        .order('orden', { ascending: true });

    if (error) return;

    // Llenar el <select> de la Columna 1
    const selectCat = document.getElementById('categoria');
    if (selectCat) {
        let opciones = cats.map(c => `<option value="${c.slug}">${c.nombre}</option>`).join('');
        opciones += '<option value="salsa">Salsa (Gratis)</option>';
        opciones += '<option value="adicion">Adición (Aumenta precio)</option>';
        selectCat.innerHTML = opciones;
    }

    // Llenar el Modal de Categorías
    const listaCatsModal = document.getElementById('lista-categorias-admin-modal');
    if (listaCatsModal) {
        listaCatsModal.innerHTML = cats.map(c => `
            <div class="item-admin" style="background: ${c.visible ? 'white' : '#ffeef0'}; border: 1px solid ${c.visible ? '#eee' : '#f5c6cb'}; margin-bottom:8px; border-radius:12px;">
                <img src="${c.imagen || 'imagenes/default.jpg'}">
                <div class="item-info">
                    <h4>${c.nombre} <small style="color:gray;">(${c.slug})</small></h4>
                    <span class="stock-badge ${c.visible ? 'in-stock' : 'out-stock'}">
                        ${c.visible ? 'Visible' : 'Oculto'}
                    </span>
                </div>
                <button class="btn-edit" onclick="toggleVisibilidadCat(${c.id}, ${c.visible})">${c.visible ? '👁️' : '🚫'}</button>
                <button class="btn-edit" onclick='editarCat(${JSON.stringify(c).replace(/"/g, '&quot;')})'>✏️</button>
                <button class="btn-del" onclick="eliminarCategoria(${c.id})">🗑️</button>
            </div>
        `).join('');
    }
}

window.toggleVisibilidadCat = async (id, estadoActual) => {
    await supabase.from('categorias').update({ visible: !estadoActual }).eq('id', id);
    cargarCategoriasAdmin();
};

window.guardarCategoria = async () => {
    const nombre = document.getElementById('cat-nombre').value;
    const slug = document.getElementById('cat-slug').value;
    const fotoFile = document.getElementById('cat-foto-archivo').files[0];
    const orden = document.getElementById('cat-orden').value;

    if (!nombre || !slug) return alert("Por favor completa nombre y código");

    let urlImagen = "";

    if (editandoCatId) {
        const { data: catExistente } = await supabase
            .from('categorias')
            .select('imagen_url')
            .eq('id', editandoCatId)
            .single();
        
        if (catExistente) urlImagen = catExistente.imagen_url;
    }

    if (fotoFile) {
        const fileExt = fotoFile.name.split('.').pop();
        const fileName = `cat_${Math.random()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('productos')
            .upload(fileName, fotoFile);

        if (uploadError) {
            console.error("Error subiendo imagen:", uploadError);
        } else {
            const { data: urlData } = supabase.storage.from('productos').getPublicUrl(fileName);
            urlImagen = urlData.publicUrl;
        }
    }

    const datos = {
        nombre: nombre,
        slug: slug,
        imagen_url: urlImagen,
        orden: parseInt(orden) || 0
    };

    if (editandoCatId) {
        const { error } = await supabase.from('categorias').update(datos).eq('id', editandoCatId);
        if (error) {
            alert("Error al actualizar: " + error.message);
        } else {
            alert("Categoría actualizada con éxito");
            location.reload();
        }
    } else {
        datos.visible = true;
        const { error } = await supabase.from('categorias').insert([datos]);
        if (error) {
            alert("Error al crear: " + error.message);
        } else {
            alert("¡Categoría creada correctamente!");
            location.reload();
        }
    }
};

window.editarCat = (c) => {
    editandoCatId = c.id;
    document.getElementById('cat-nombre').value = c.nombre;
    document.getElementById('cat-slug').value = c.slug;
    document.getElementById('cat-orden').value = c.orden;
    document.getElementById('btnGuardarCat').innerText = "ACTUALIZAR MENÚ";
    document.getElementById('btnCancelarCat').style.display = "block";
    cerrarModalCategorias();
};

window.cancelarEdicionCat = () => {
    editandoCatId = null;
    document.getElementById('cat-nombre').value = "";
    document.getElementById('cat-slug').value = "";
    document.getElementById('cat-orden').value = "1";
    document.getElementById('btnGuardarCat').innerText = "+ CREAR SECCIÓN";
    document.getElementById('btnCancelarCat').style.display = "none";
};

window.eliminarCategoria = async (id) => {
    if (confirm("¿Seguro que quieres borrar esta categoría?")) {
        await supabase.from('categorias').delete().eq('id', id);
        cargarCategoriasAdmin();
    }
};

window.abrirModalCategorias = () => document.getElementById('modal-gestionar-cats').style.display = 'flex';
window.cerrarModalCategorias = () => document.getElementById('modal-gestionar-cats').style.display = 'none';

// =========================================
// ✨ GESTIÓN DE PRODUCTOS
// =========================================

window.guardar = async () => {
    const cat = document.getElementById('categoria').value;
    const nom = document.getElementById('nombre').value;
    let pre = document.getElementById('precio').value;
    let des = document.getElementById('descripcion').value;
    const fotoFile = document.getElementById('foto-archivo').files[0];

    if (!nom) return alert("El nombre es obligatorio");

    if (cat === 'salsa') {
        pre = 0;
        des = "Salsa de la casa";
    }

    let urlImagen = "";
    if (editandoId) {
        const { data: prod } = await supabase.from('productos').select('imagen').eq('id', editandoId).single();
        urlImagen = prod.imagen;
    }

    if (fotoFile) {
        const fileExt = fotoFile.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const { data: uploadData, error: uploadError } = await supabase.storage
            .from('productos')
            .upload(fileName, fotoFile);
        
        if (uploadError) return alert("Error subiendo foto: " + uploadError.message);
        
        const { data: urlData } = supabase.storage.from('productos').getPublicUrl(fileName);
        urlImagen = urlData.publicUrl;
    }

    const datos = { 
        categoria: cat, 
        nombre: nom, 
        precio: parseFloat(pre) || 0, 
        descripcion: des, 
        imagen: urlImagen,
        disponible: true 
    };

    try {
        if (editandoId) {
            const { error } = await supabase.from('productos').update(datos).eq('id', editandoId);
            if (error) throw error;
            alert("Producto actualizado");
        } else {
            const { error } = await supabase.from('productos').insert([datos]);
            if (error) throw error;
            alert("Producto guardado");
        }
        cancelarEdicion();
        await consultar();
    } catch (err) {
        alert("Error: " + err.message);
    }
};

document.getElementById('btnGuardar').addEventListener('click', window.guardar);

async function consultar() {
    const { data: productos, error } = await supabase.from('productos').select('*').neq('id', 0);
    if (error) return;

    const lista = document.getElementById('lista-admin');
    lista.innerHTML = "";

    const cats = [...new Set(productos.map(p => p.categoria))];

    cats.forEach(cat => {
        const items = productos.filter(p => p.categoria === cat);
        const divCat = document.createElement('div');
        divCat.className = 'categoria-bloque';
        
        // Verificamos si esta categoría debe estar abierta
        const estaAbierta = categoriasAbiertas.has(cat);

        divCat.innerHTML = `
            <div class="categoria-header" onclick="toggleAcordeon('${cat}')">
                <span>${cat.toUpperCase()} (${items.length})</span>
                <span>${estaAbierta ? '▲' : '▼'}</span>
            </div>
            <div id="cont-${cat}" class="categoria-contenido" style="display: ${estaAbierta ? 'block' : 'none'}">
                ${items.map(p => `
                    <div class="item-admin">
                        <img src="${p.imagen || 'imagenes/default.jpg'}">
                        <div class="item-info">
                            <h4>${p.nombre}</h4>
                            <span class="stock-badge ${p.disponible ? 'in-stock' : 'out-stock'}">
                                ${p.disponible ? 'Disponible' : 'Agotado'}
                            </span>
                        </div>
                        <button class="btn-edit" onclick="toggleDisponibilidad('${cat}', ${p.id}, ${p.disponible})">${p.disponible ? '✅' : '❌'}</button>
                        <button class="btn-edit" onclick="editarProducto(${JSON.stringify(p).replace(/"/g, '&quot;')})">✏️</button>
                        <button class="btn-del" onclick="eliminarProducto(${p.id})">🗑️</button>
                    </div>
                `).join('')}
            </div>
        `;
        lista.appendChild(divCat);
    });
}

// Modificado para recibir la categoría y no cerrar el menú
window.toggleDisponibilidad = async (catNombre, id, estadoActual) => {
    const { error } = await supabase.from('productos').update({ disponible: !estadoActual }).eq('id', id);
    if (error) alert("Error: " + error.message);
    
    // Aseguramos que la categoría se mantenga abierta al refrescar la lista
    categoriasAbiertas.add(catNombre);
    consultar();
};

window.editarProducto = (p) => {
    editandoId = p.id;
    document.getElementById('categoria').value = p.categoria;
    document.getElementById('nombre').value = p.nombre;
    document.getElementById('precio').value = p.precio;
    document.getElementById('descripcion').value = p.descripcion;
    
    document.getElementById('form-titulo').innerText = "✏️ Editando...";
    document.getElementById('btnCancelar').style.display = "block";
    document.getElementById('btnGuardar').innerText = "ACTUALIZAR";
    
    if (typeof ajustarCampos === "function") ajustarCampos(); 
};

window.eliminarProducto = async (id) => {
    if (confirm("¿Eliminar este producto?")) {
        await supabase.from('productos').delete().eq('id', id);
        consultar();
    }
};

window.toggleAcordeon = (id) => {
    const el = document.getElementById(`cont-${id}`);
    if (el) {
        if (el.style.display === 'block') {
            el.style.display = 'none';
            categoriasAbiertas.delete(id); // Quitar de la lista de abiertos
        } else {
            el.style.display = 'block';
            categoriasAbiertas.add(id); // Agregar a la lista de abiertos
        }
        consultar(); // Refrescamos para que los iconos ▲/▼ se actualicen
    }
};

window.cancelarEdicion = () => {
    editandoId = null;
    document.getElementById('nombre').value = "";
    document.getElementById('precio').value = "";
    document.getElementById('descripcion').value = "";
    document.getElementById('form-titulo').innerText = "➕ Nuevo Item";
    document.getElementById('btnGuardar').innerText = "GUARDAR ITEM";
    document.getElementById('btnCancelar').style.display = "none";
};

cargarCategoriasAdmin();
consultar();