/*
  Usamos 'DOMContentLoaded' para asegurarnos de que todo el script
  se ejecute solo después de que el HTML haya sido completamente
  cargado y parseado por el navegador.
*/
document.addEventListener('DOMContentLoaded', () => {

    // =============================================
    // SELECTORES GLOBALES (Existen en AMBAS páginas)
    // =============================================
    const cartCount = document.getElementById('cartCount');
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    const cartIcon = document.getElementById('cartIcon');
    const checkoutBtn = document.getElementById('checkoutBtn');
    const processPaymentBtn = document.getElementById('processPaymentBtn');
    const addToCartBtn = document.getElementById('addToCartBtn'); 
    const applyFilterBtn = document.getElementById('applyFilterBtn');
    const resetFilterBtn = document.getElementById('resetFilterBtn');

    // Instancias de Modales
    const detailsModal = new bootstrap.Modal(document.getElementById('detailsModal'));
    const cartModal = new bootstrap.Modal(document.getElementById('cartModal'));
    const paymentModal = new bootstrap.Modal(document.getElementById('paymentModal'));
    const filterModal = new bootstrap.Modal(document.getElementById('filterModal'));

    let currentVehicle = null; 
    const DATA_URL = 'https://raw.githubusercontent.com/JUANCITOPENA/Pagina_Vehiculos_Ventas/refs/heads/main/vehiculos.json';

    // =============================================
    // LÓGICA DE CARRITO PERSISTENTE (localStorage)
    // =============================================
    
    let cart = JSON.parse(localStorage.getItem('buenoRentCarCart')) || [];

    function saveCart() {
        localStorage.setItem('buenoRentCarCart', JSON.stringify(cart));
    }

    function addItemToCart(vehicle, quantity) {
        const existingItem = cart.find(item => item.codigo === vehicle.codigo);
        
        if (existingItem) {
            existingItem.quantity += quantity;
        } else {
            // NOTA: Guardamos el objeto 'vehicle' completo por si lo necesitamos
            cart.push({
                ...vehicle, // Copia todas las propiedades del vehículo
                quantity: quantity
            });
        }
        saveCart(); 
        updateCartUI(); 
    }

    function updateCartUI() {
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
        cartCount.textContent = totalItems;

        if (cart.length === 0) {
            cartItems.innerHTML = '<p class="text-center text-muted">Tu carrito está vacío.</p>';
            checkoutBtn.disabled = true;
        } else {
            cartItems.innerHTML = '';
            let total = 0;
            
            cart.forEach(item => {
                const subtotal = item.precio_venta * item.quantity; // Usamos precio_venta
                total += subtotal;
                cartItems.innerHTML += `
                    <div class="cart-item">
                        <img src="${item.logo_marca}" alt="Logo ${item.marca}" class="cart-item-logo d-none d-sm-block">
                        <img src="${item.imagen}" alt="${item.marca} ${item.modelo}" class="cart-item-img">
                        <div class="cart-item-details">
                            <h6>${item.marca} ${item.modelo}</h6>
                            <small class="text-muted">Cantidad: ${item.quantity} x ${formatPrice(item.precio_venta)}</small>
                        </div>
                        <div class="cart-item-price">${formatPrice(subtotal)}</div>
                    </div>
                `;
            });
            cartTotal.textContent = formatPrice(total);
            checkoutBtn.disabled = false;
        }
    }
    
    function formatPrice(price) {
        const numericPrice = Number(price) || 0;
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
        }).format(numericPrice);
    }
    
    function processPayment() {
        const paymentForm = document.getElementById('paymentForm');
        if (paymentForm.checkValidity()) {
            alert('¡Pago exitoso! Gracias por su compra. Se está generando su factura.');
            generateInvoice();
            
            cart = []; 
            saveCart(); 
            updateCartUI(); 
            
            paymentModal.hide();
            paymentForm.reset();
        } else {
            paymentForm.reportValidity();
        }
    }
    
    function generateInvoice() {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const customerName = document.getElementById('paymentName').value || "Cliente";
        const purchaseDate = new Date().toLocaleDateString('es-DO');
        let total = 0;
        let yPos = 40;
        doc.setFontSize(22);
        doc.text("Factura - Bueno Rent Car", 105, 20, { align: 'center' });
        doc.setFontSize(12);
        doc.text(`Cliente: ${customerName}`, 20, 30);
        doc.text(`Fecha: ${purchaseDate}`, 180, 30, { align: 'right' });
        doc.setLineWidth(0.5);
        doc.line(20, yPos, 190, yPos);
        yPos += 10;
        doc.setFont("helvetica", "bold");
        doc.text("Cantidad", 20, yPos);
        doc.text("Descripción", 50, yPos);
        doc.text("Precio Unit.", 140, yPos, { align: 'right' });
        doc.text("Subtotal", 180, yPos, { align: 'right' });
        yPos += 7;
        doc.setFont("helvetica", "normal");
        cart.forEach(item => {
            const subtotal = item.precio_venta * item.quantity;
            total += subtotal;
            doc.text(`${item.quantity}x`, 20, yPos);
            doc.text(`${item.marca} ${item.modelo}`, 50, yPos);
            doc.text(formatPrice(item.precio_venta), 140, yPos, { align: 'right' });
            doc.text(formatPrice(subtotal), 180, yPos, { align: 'right' });
            yPos += 7;
        });
        yPos += 5;
        doc.setLineWidth(0.5);
        doc.line(130, yPos, 190, yPos);
        yPos += 7;
        doc.setFont("helvetica", "bold");
        doc.setFontSize(14);
        doc.text("TOTAL:", 130, yPos);
        doc.text(formatPrice(total), 180, yPos, { align: 'right' });
        doc.save(`factura_BuenoRentCar_${customerName.replace(/\s/g, '_')}.pdf`);
    }

    function handleAddToCart() {
        const quantityInput = document.getElementById('quantityInput');
        const quantity = parseInt(quantityInput.value, 10);

        if (quantity > 0 && currentVehicle) {
            addItemToCart(currentVehicle, quantity);
            detailsModal.hide();
            cartCount.classList.add('pulse');
            setTimeout(() => cartCount.classList.remove('pulse'), 500);
        } else {
            alert('Por favor, ingrese una cantidad válida.');
        }
    }
    
    function showDetailsModal(vehicle) {
        currentVehicle = vehicle; // Guardamos el vehículo actual
        document.getElementById('detailsModalLabel').textContent = `${vehicle.marca} ${vehicle.modelo}`;
        document.getElementById('modalImage').src = vehicle.imagen;
        document.getElementById('modalImage').alt = `Imagen de ${vehicle.marca} ${vehicle.modelo}`;
        document.getElementById('modalTitle').textContent = `${vehicle.marca} ${vehicle.modelo}`;
        document.getElementById('modalDescription').textContent = vehicle.descripcion || "No hay descripción disponible.";
        document.getElementById('modalCategory').textContent = `Categoría: ${vehicle.categoria}`;
        document.getElementById('modalType').textContent = `Tipo: ${(vehicle.tipo || '').replace(/[\u{1F600}-\u{1F64F}]/gu, '').trim()}`;
        document.getElementById('modalPrice').textContent = `Precio: ${formatPrice(vehicle.precio_venta)}`;
        document.getElementById('quantityInput').value = 1;
        detailsModal.show();
    }


    // =============================================
    // EVENT LISTENERS GLOBALES (AMBAS PÁGINAS)
    // =============================================
    
    cartIcon.addEventListener('click', (e) => {
        e.preventDefault();
        updateCartUI(); 
        cartModal.show();
    });

    checkoutBtn.addEventListener('click', () => {
        if (cart.length > 0) {
            cartModal.hide();
            paymentModal.show();
        }
    });

    processPaymentBtn.addEventListener('click', processPayment);
    addToCartBtn.addEventListener('click', handleAddToCart);
    
    // ========================================================
    // LÓGICA SÓLO PARA LA PÁGINA DE VEHÍCULOS (vehiculos.html)
    // ========================================================

    const productsContainer = document.getElementById('productsContainer');
    const searchInput = document.getElementById('searchInput');
    const loadingSpinner = document.getElementById('loadingSpinner');
    const filterButton = document.getElementById('filterButton'); 
    const filterCategories = document.getElementById('filterCategories');
    const filterBrands = document.getElementById('filterBrands');
    const minPriceInput = document.getElementById('minPriceInput');
    const maxPriceInput = document.getElementById('maxPriceInput');
    
    if (productsContainer && searchInput && loadingSpinner && filterButton && filterCategories) {
        
        let vehiclesData = []; // Guardará todos los vehículos del JSON

        async function loadVehicles() {
            showLoading(true);
            try {
                const response = await fetch(DATA_URL);
                if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
                const data = await response.json();
                vehiclesData = data;
                displayVehicles(vehiclesData); 
                populateFilters(vehiclesData); 
            } catch (error) {
                console.error('Error al cargar los vehículos:', error);
                productsContainer.innerHTML = `<div class="col-12"><div class="alert alert-danger" role="alert">Error al cargar los datos.</div></div>`;
            } finally {
                showLoading(false);
            }
        }

        function showLoading(isLoading) {
            loadingSpinner.style.display = isLoading ? 'block' : 'none';
            productsContainer.style.display = isLoading ? 'none' : 'flex';
        }

        function displayVehicles(vehicles) {
            productsContainer.innerHTML = '';
            
            if (vehicles.length === 0) {
                productsContainer.innerHTML = `<div class="col-12"><p class="text-center text-muted">No se encontraron vehículos que coincidan con los filtros.</p></div>`;
                return;
            }

            vehicles.forEach(vehicle => {
                const vehicleType = (vehicle.tipo || '').replace(/[\u{1F600}-\u{1F64F}]/gu, '').trim();
                const card = document.createElement('div');
                card.className = 'col-lg-4 col-md-6 mb-4';
                card.setAttribute('role', 'listitem');
                card.innerHTML = `
                    <div class="card h-100 shadow-sm">
                        <img src="${vehicle.imagen}" class="card-img-top" alt="Imagen de ${vehicle.marca} ${vehicle.modelo}" loading="lazy">
                        <div class="card-body">
                            <h5 class="card-title">${vehicle.marca} ${vehicle.modelo}</h5>
                            <p class="card-text category text-muted">${vehicle.categoria}</p>
                            <p class="card-text type text-muted">${vehicleType}</p>
                            <p class="card-price">${formatPrice(vehicle.precio_venta)}</p>
                            <button class="btn btn-danger w-100 viewDetailsBtn" data-codigo="${vehicle.codigo}" aria-label="Ver detalles de ${vehicle.marca} ${vehicle.modelo}">
                                Ver Detalles
                            </button>
                        </div>
                    </div>
                `;
                productsContainer.appendChild(card);
            });
        }

        function populateFilters(vehicles) {
            const categories = [...new Set(vehicles.map(v => v.categoria))].sort();
            const brands = [...new Set(vehicles.map(v => v.marca))].sort();

            filterCategories.innerHTML = ''; 
            categories.forEach((category, index) => {
                filterCategories.innerHTML += `
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" value="${category}" id="cat-${index}">
                        <label class="form-check-label" for="cat-${index}">${category}</label>
                    </div>
                `;
            });

            filterBrands.innerHTML = '';
            brands.forEach((brand, index) => {
                filterBrands.innerHTML += `
                    <div class="form-check">
                        <input class="form-check-input" type="checkbox" value="${brand}" id="brand-${index}">
                        <label class="form-check-label" for="brand-${index}">${brand}</label>
                    </div>
                `;
            });
        }

        function applyAdvancedFilters() {
            const selectedCategories = [...document.querySelectorAll('#filterCategories .form-check-input:checked')].map(cb => cb.value);
            const selectedBrands = [...document.querySelectorAll('#filterBrands .form-check-input:checked')].map(cb => cb.value);
            const minPrice = parseFloat(minPriceInput.value) || 0;
            const maxPrice = parseFloat(maxPriceInput.value) || Infinity;
            const searchTerm = searchInput.value.toLowerCase().trim();

            let filteredVehicles = vehiclesData;

            if (searchTerm) {
                filteredVehicles = filteredVehicles.filter(vehicle => 
                    vehicle.marca.toLowerCase().includes(searchTerm) || 
                    vehicle.modelo.toLowerCase().includes(searchTerm) || 
                    vehicle.categoria.toLowerCase().includes(searchTerm)
                );
            }
            if (selectedCategories.length > 0) {
                filteredVehicles = filteredVehicles.filter(vehicle => selectedCategories.includes(vehicle.categoria));
            }
            if (selectedBrands.length > 0) {
                filteredVehicles = filteredVehicles.filter(vehicle => selectedBrands.includes(vehicle.marca));
            }
            filteredVehicles = filteredVehicles.filter(vehicle => 
                vehicle.precio_venta >= minPrice && vehicle.precio_venta <= maxPrice
            );

            displayVehicles(filteredVehicles);
            filterModal.hide(); 
        }

        function resetFilters() {
            document.querySelectorAll('#filterCategories .form-check-input').forEach(cb => cb.checked = false);
            document.querySelectorAll('#filterBrands .form-check-input').forEach(cb => cb.checked = false);
            minPriceInput.value = '';
            maxPriceInput.value = '';
            searchInput.value = ''; 
            displayVehicles(vehiclesData);
            filterModal.hide();
        }
        
        // --- Listeners de la página de vehículos ---
        searchInput.addEventListener('input', applyAdvancedFilters);
        
        filterButton.addEventListener('click', () => {
            filterModal.show();
        });

        applyFilterBtn.addEventListener('click', applyAdvancedFilters);
        resetFilterBtn.addEventListener('click', resetFilters);

        productsContainer.addEventListener('click', (e) => {
            const detailsButton = e.target.closest('.viewDetailsBtn');
            if (detailsButton) {
                const codigo = parseInt(detailsButton.dataset.codigo, 10);
                const vehicle = vehiclesData.find(v => v.codigo === codigo);
                if (vehicle) {
                    // Pasamos el objeto 'vehicle' completo
                    showDetailsModal(vehicle);
                }
            }
        });

        loadVehicles();
    }

    // ========================================================
    // N-U-E-V-O: LÓGICA SÓLO PARA LA PÁGINA DE INICIO (index.html)
    // ========================================================

    const featuredContainer = document.getElementById('featuredVehiclesContainer');
    const featuredSpinner = document.getElementById('featuredLoadingSpinner');
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault(); // Prevenir que se recargue la página
            
            // Simulación de envío
            alert('¡Mensaje enviado con éxito! (Esto es una simulación, en un proyecto real se enviaría a un servidor)');
            
            // Limpiar el formulario
            contactForm.reset();
        });
    }

    // Si encontramos el contenedor de vehículos destacados...
    if (featuredContainer && featuredSpinner) {

        async function loadFeaturedVehicles() {
            try {
                const response = await fetch(DATA_URL);
                if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
                const data = await response.json();
                
                // Tomamos solo los 3 primeros vehículos
                const featuredVehicles = data.slice(0, 3);
                displayFeaturedVehicles(featuredVehicles);

            } catch (error) {
                console.error('Error al cargar vehículos destacados:', error);
                featuredContainer.innerHTML = `<p class="text-danger">No se pudieron cargar los vehículos.</p>`;
            } finally {
                featuredSpinner.style.display = 'none'; // Ocultar spinner
            }
        }

        function displayFeaturedVehicles(vehicles) {
            featuredContainer.innerHTML = '';
            if (vehicles.length === 0) return;

            vehicles.forEach(vehicle => {
                const vehicleType = (vehicle.tipo || '').replace(/[\u{1F600}-\u{1F64F}]/gu, '').trim();
                const card = document.createElement('div');
                card.className = 'col-lg-4 col-md-6 mb-4'; // Usamos col-lg-4 para 3 en una fila
                card.setAttribute('role', 'listitem');
                card.innerHTML = `
                    <div class="card h-100 shadow-sm">
                        <img src="${vehicle.imagen}" class="card-img-top" alt="Imagen de ${vehicle.marca} ${vehicle.modelo}" loading="lazy">
                        <div class="card-body">
                            <h5 class="card-title">${vehicle.marca} ${vehicle.modelo}</h5>
                            <p class="card-text category text-muted">${vehicle.categoria}</p>
                            <p class="card-price">${formatPrice(vehicle.precio_venta)}</p>
                            
                            <button class="btn btn-danger w-100 viewDetailsBtn" data-codigo="${vehicle.codigo}">
                                Ver Detalles
                            </button>
                        </div>
                    </div>
                `;
                featuredContainer.appendChild(card);
            });
            
            // Añadimos el listener para los botones 'Ver Detalles' que acabamos de crear
            featuredContainer.addEventListener('click', async (e) => {
                const detailsButton = e.target.closest('.viewDetailsBtn');
                if (detailsButton) {
                    const codigo = parseInt(detailsButton.dataset.codigo, 10);
                    // Como no tenemos 'vehiclesData' aquí, lo buscamos en el JSON
                    const response = await fetch(DATA_URL);
                    const data = await response.json();
                    const vehicle = data.find(v => v.codigo === codigo);
                    if (vehicle) {
                        showDetailsModal(vehicle);
                    }
                }
            });
        }

        loadFeaturedVehicles();
    }
    
    // =============================================
    // INICIALIZACIÓN GLOBAL
    // =============================================
    
    updateCartUI(); 

});