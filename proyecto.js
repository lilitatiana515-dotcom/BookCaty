// --- FUNCIONALIDAD DE REGISTRO CON BASE DE DATOS ---
document.getElementById("linkRegistro")?.addEventListener("click", async function (e) {
  e.preventDefault();
  const nuevoUsuario = prompt("📜 Escribe tu nombre de Explorador:");
  const nuevaClave = prompt("🔑 Crea tu Llave Mágica (Contraseña):");

  if (nuevoUsuario && nuevaClave) {
    try {
      const respuesta = await fetch('http://localhost:3000/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: nuevoUsuario, password: nuevaClave })
      });
      const data = await respuesta.json();
      if (respuesta.ok) {
        alert("✨ ¡Registro exitoso! Ya estás en la base de datos.");
      } else {
        alert("⚠️ " + (data.error || "Error al registrar"));
      }
    } catch (error) {
      alert("❌ No se pudo conectar con el servidor.");
    }
  }
});

// --- FUNCIONALIDAD DE LOGIN ---
document.getElementById("loginForm")?.addEventListener("submit", async function (event) {
  event.preventDefault();
  const userIn = document.getElementById("username").value;
  const passIn = document.getElementById("password").value;
  const boton = document.getElementById("enterBtn");

  boton.innerText = "Consultando Guardianes...";
  boton.disabled = true;

  try {
    const respuesta = await fetch('http://localhost:3000/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: userIn, password: passIn })
    });
    const data = await respuesta.json();
    if (data.success) {
      alert("✨ ¡Acceso concedido!");
      window.location.href = "inicio.html";
    } else {
      alert("❌ " + (data.message || "Error"));
      boton.innerText = "Abrir Portal";
      boton.disabled = false;
    }
  } catch (error) {
    alert("❌ Error de conexión.");
    boton.disabled = false;
  }
});

// ── ESTADO DEL CARRITO ──
let cart = [];
let currentModalCard = null;

function parsePrice(priceStr) {
  if (!priceStr) return 0;
  const clean = priceStr.toString().replace(/[^0-9]/g, "");
  const num = parseInt(clean);
  return isNaN(num) ? 0 : num;
}

// ── MODAL (VER MÁS) ──
function openModal(cardElement) {
  // Aseguramos que tome la tarjeta aunque se haga clic en el botón
  const bookCard = cardElement.closest(".book-card");
  if (!bookCard) return;

  currentModalCard = bookCard;
  
  document.getElementById("modal-genre").textContent = bookCard.dataset.genre || "";
  document.getElementById("modal-title").textContent = bookCard.dataset.title || "";
  document.getElementById("modal-author").textContent = "✍️ " + (bookCard.dataset.author || "");
  document.getElementById("modal-desc").textContent = bookCard.dataset.desc || "";
  document.getElementById("modal-price").textContent = bookCard.dataset.price || "";
  document.getElementById("modal-cover").style.setProperty("--modal-cover", `url('${bookCard.dataset.cover}')`);

  document.getElementById("modal-overlay").classList.add("open");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  document.getElementById("modal-overlay").classList.remove("open");
  document.body.style.overflow = "";
  currentModalCard = null;
}

// ── CARRITO Y BASE DE DATOS ──

function addToCart(btn) {
  const card = btn.closest(".book-card");
  const id = card.getAttribute("data-title"); // Usamos el título como ID único
  const price = card.getAttribute("data-price");
  const title = card.getAttribute("data-title");
  const cover = card.getAttribute("data-cover");

  // 1. Buscar si el libro ya está en el carrito
  const existingItem = cart.find(item => item.id === id);

  if (existingItem) {
    // Si ya existe, sumamos 1 a la cantidad
    existingItem.quantity += 1;
    showToast(`📚 Cantidad de "${title}" aumentada`);
  } else {
    // Si es nuevo, lo añadimos con cantidad 1
    cart.push({ id, title, price, cover, quantity: 1 });
    showToast("🛒 Libro añadido al carrito");
  }

  renderCart();
}

function addToCartFromModal() {
  if (!currentModalCard) return;
  _addBookToCart(currentModalCard);
  closeModal();
}

async function _addBookToCart(card) {
  const item = {
    id: card.dataset.title,
    title: card.dataset.title,
    author: card.dataset.author,
    price: card.dataset.price,
    cover: card.dataset.cover,
    username: "Explorador_Misterioso" // Puedes cambiar esto por el usuario real
  };

  if (cart.find((i) => i.id === item.id)) {
    showToast("📚 Ya está en tu carrito");
    return;
  }

  // Guardar en la base de datos (SQLite)
  try {
    const respuesta = await fetch('http://localhost:3000/agregar-favorito', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: item.username,
        titulo: item.title,
        autor: item.author,
        portada: item.cover,
        precio: item.price
      })
    });

    if (respuesta.ok) {
      cart.push(item);
      renderCart();
      showToast("✨ Guardado: " + item.title);
    }
  } catch (error) {
    showToast("❌ No se pudo guardar en la base de datos");
  }
}

function renderCart() {
  const container = document.getElementById("cart-items");
  const totalEl = document.getElementById("cart-total");
  const badges = [document.getElementById("fab-badge"), document.getElementById("nav-cart-count")];

  // Actualizar badges con el total de unidades (no solo de libros diferentes)
  const totalUnidades = cart.reduce((sum, item) => sum + item.quantity, 0);
  badges.forEach(b => { if(b) { b.textContent = totalUnidades; b.style.display = totalUnidades > 0 ? "flex" : "none"; }});

  // Calcular el total: (Precio x Cantidad)
  const totalMoney = cart.reduce((sum, item) => {
    return sum + (parsePrice(item.price) * item.quantity);
  }, 0);

  if (totalEl) totalEl.textContent = "COP " + totalMoney.toLocaleString('es-CO');

  container.innerHTML = ""; // Limpiar contenedor

  cart.forEach((item) => {
    const el = document.createElement("div");
    el.className = "cart-item";
    const subtotalItem = parsePrice(item.price) * item.quantity;

    el.innerHTML = `
      <div class="cart-item-cover" style="--item-cover: url('${item.cover}')"></div>
      <div class="cart-item-info">
        <div class="cart-item-title">${item.title}</div>
        <div class="cart-item-price">
            ${item.quantity} x COP ${parsePrice(item.price).toLocaleString('es-CO')}
            <br>
            <strong>Subtotal: COP ${subtotalItem.toLocaleString('es-CO')}</strong>
        </div>
      </div>
      <button class="cart-item-remove" onclick="removeFromCart('${item.id.replace(/'/g, "\\'")}')">✕</button>
    `;
    container.appendChild(el);
  });
}

function removeFromCart(id) {
  cart = cart.filter((i) => i.id !== id);
  renderCart();
}

function toggleCart() {
  document.getElementById("cart-panel").classList.toggle("open");
}

function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });


// Abrir vista previa
// --- CORRECCIÓN: EVENTO DE PAGO (VISTA PREVIA) ---
document.addEventListener("DOMContentLoaded", () => {
    const btnPagar = document.getElementById("btn-pagar");

    if (btnPagar) {
        btnPagar.addEventListener("click", function() {
            if (cart.length === 0) {
                showToast("🛒 El carrito está vacío");
                return;
            }
            
            const renderArea = document.getElementById("invoice-render");
            // CORRECCIÓN: El total debe multiplicar precio por cantidad
            const total = cart.reduce((sum, i) => sum + (parsePrice(i.price) * (i.quantity || 1)), 0);
            
            // Generar vista previa visual en HTML con cantidades
            let itemsHTML = cart.map(item => 
                `<div style="display:flex; justify-content:space-between; margin-bottom: 5px;">
                    <span>${item.quantity || 1}x ${item.title.substring(0, 20)}</span>
                    <span>COP ${(parsePrice(item.price) * (item.quantity || 1)).toLocaleString('es-CO')}</span>
                </div>`
            ).join('');

            renderArea.innerHTML = `
                <h3 style="text-align:center; color:#e94560; margin-top:0;">BOOKCATY</h3>
                <p style="text-align:center; font-size:12px;">Fecha: ${new Date().toLocaleDateString()}</p>
                <hr style="border:0; border-top:1px dashed #ccc;">
                <div style="max-height: 200px; overflow-y: auto;">
                    ${itemsHTML}
                </div>
                <hr style="border:0; border-top:1px solid #333;">
                <div style="display:flex; justify-content:space-between; font-weight: bold; font-size: 1.1em;">
                    <span>TOTAL:</span>
                    <span>COP ${total.toLocaleString('es-CO')}</span>
                </div>
            `;

            document.getElementById("invoice-modal").classList.add("open");
        });
    }
});

function closeInvoiceModal() {
    document.getElementById("invoice-modal").classList.remove("open");
}

// Función final para descargar
async function descargarPDF() {
    const nombre = document.getElementById("inv-name").value || "Explorador Anónimo";
    const metodo = document.getElementById("inv-method").value;
    
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    const total = cart.reduce((sum, i) => sum + parsePrice(i.price), 0);

    // --- ENCABEZADO DORADO ---
    doc.setFontSize(26);
    doc.setTextColor(218, 165, 32); // Dorado (Goldenrod)
    doc.text("BOOKCATY", 105, 25, { align: "center" });
    
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text("Portal de Libros Mágicos", 105, 32, { align: "center" });

    // --- DATOS DEL CLIENTE ---
    doc.setDrawColor(218, 165, 32); // Línea dorada
    doc.line(20, 38, 190, 38);

    doc.setFontSize(11);
    doc.setTextColor(40);
    doc.text(`CLIENTE: ${nombre.toUpperCase()}`, 20, 50);
    doc.text(`MÉTODO: ${metodo}`, 20, 57);
    doc.text(`FECHA: ${new Date().toLocaleDateString()}`, 150, 50);

    // --- TABLA DE PRODUCTOS ---
    doc.setFillColor(245, 245, 245);
    doc.rect(20, 65, 170, 8, 'F');
    doc.setTextColor(0);
    doc.setFont(undefined, 'bold');
    doc.text("DESCRIPCIÓN", 25, 71);
    doc.text("TOTAL", 160, 71);
    doc.setFont(undefined, 'normal');

   // Dentro de descargarPDF, busca el cart.forEach:
    let y = 82;
    cart.forEach((item) => {
        let p = parsePrice(item.price);
        let subtotal = p * item.quantity;
        
        // Escribimos: Cantidad x Título
        doc.text(`${item.quantity}x ${item.title.substring(0, 35)}`, 25, y);
        doc.text(`COP ${subtotal.toLocaleString('es-CO')}`, 160, y);
        y += 10;
    });

    // --- TOTAL FINAL ---
    doc.line(20, y, 190, y);
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(233, 69, 96); // Tu color rosado para el precio final
    doc.text(`TOTAL PAGADO: COP ${total.toLocaleString('es-CO')}`, 190, y + 12, { align: "right" });

  
    // --- PIE DE PÁGINA ---
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(218, 165, 32); 
    doc.text("¡GRACIAS POR TU COMPRA EN BOOKCATY!", 105, 275, { align: "center" });
    
    doc.setFontSize(9);
    doc.setFont(undefined, 'italic');
    doc.setTextColor(150);
    doc.text("Este recibo ha sido autenticado por los Guardianes de BookCaty.", 105, 282, { align: "center" });
    doc.text(" Que estos libros expandan tu universo ", 105, 288, { align: "center" });

    doc.save(`Factura_BookCaty_${nombre.replace(/\s/g, '_')}.pdf`);

    // Descarga
    doc.save(`Factura_BookCaty_${nombre.replace(/\s/g, '_')}.pdf`);
    closeInvoiceModal();
    showToast("📜 ¡Factura dorada generada!");

    
    closeInvoiceModal();
    
    
    cart = [];
    renderCart();

    // Mostrar el gran mensaje de gracias
    const renderArea = document.getElementById("invoice-render"); 
    alert("✨ ¡Muchas gracias por tu compra, explorador! ✨\n\nTu factura se ha generado y los libros han sido reservados en tu biblioteca mágica.");
}

// ── FILTRO POR CATEGORÍA (chips) ──
document.querySelectorAll(".cat-chip").forEach(chip => {
  chip.addEventListener("click", function () {
    // Marcar el chip activo
    document.querySelectorAll(".cat-chip").forEach(c => c.classList.remove("active"));
    this.classList.add("active");

    filtrarLibros();
  });
});

function filtrarLibros() {
  const chipActivo = document.querySelector(".cat-chip.active");
  const categoriaSeleccionada = chipActivo ? chipActivo.textContent.trim().toLowerCase() : "todos";
  const textoBusqueda = (document.getElementById("search-input")?.value || "").toLowerCase();

  document.querySelectorAll(".book-card").forEach(card => {
    const genero = (card.dataset.genre || "").toLowerCase();
    const titulo = (card.dataset.title || "").toLowerCase();
    const autor = (card.dataset.author || "").toLowerCase();

    // Coincide con la categoría del chip
    const coincideCategoria =
      categoriaSeleccionada === "todos" ||
      genero.includes(categoriaSeleccionada) ||
      // Mapeos especiales para que los chips encuentren sus secciones
      (categoriaSeleccionada === "romance" && genero.includes("romance")) ||
      (categoriaSeleccionada === "juvenil" && genero.includes("juvenil")) ||
      (categoriaSeleccionada === "misterio" && genero.includes("misterio")) ||
      (categoriaSeleccionada === "suspenso" && genero.includes("suspenso")) ||
      (categoriaSeleccionada === "dark romance" && genero.includes("dark")) ||
      (categoriaSeleccionada === "fantasia" && (genero.includes("fantas") || genero.includes("fantasy")));

    // Coincide con el texto del buscador
    const coincideBusqueda =
      textoBusqueda === "" ||
      titulo.includes(textoBusqueda) ||
      autor.includes(textoBusqueda) ||
      genero.includes(textoBusqueda);

    card.style.display = coincideCategoria && coincideBusqueda ? "" : "none";
  });

  
  document.querySelectorAll(".book-grid").forEach(grid => {
    const visibles = grid.querySelectorAll(".book-card:not([style*='display: none'])");
    const titulo = grid.previousElementSibling; 
    const hayVisibles = visibles.length > 0;
    grid.style.display = hayVisibles ? "" : "none";
    if (titulo && titulo.classList.contains("section-title")) {
      titulo.style.display = hayVisibles ? "" : "none";
    }
  });
}