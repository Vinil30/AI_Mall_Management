// Global variables
let socket;
let crowdChart;
let products = [];
let cart = [];
let currentProduct = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeSocket();
    initializeNavigation();
    initializeEventListeners();
    loadCrowdStatus();
    loadProducts();
    initializeCrowdChart();
    setDefaultPickupTime();
});

// Socket.IO initialization
function initializeSocket() {
    socket = io();
    
    socket.on('connect', () => {
        console.log('Connected to server');
    });
    
    socket.on('newAlert', (alert) => {
        showNotification(`New Alert: ${alert.title}`, alert.message);
    });
}

// Navigation functionality
function initializeNavigation() {
    const navLinks = document.querySelectorAll('.nav-link');
    const sections = document.querySelectorAll('.section');
    
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSection = link.getAttribute('data-section');
            
            // Update active nav link
            navLinks.forEach(l => l.classList.remove('active'));
            link.classList.add('active');
            
            // Show target section
            sections.forEach(section => {
                section.classList.remove('active');
                if (section.id === targetSection) {
                    section.classList.add('active');
                }
            });
        });
    });
}

// Event listeners
function initializeEventListeners() {
    // Product search
    document.getElementById('productSearch').addEventListener('input', filterProducts);
    
    // Category filters
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            filterProducts();
        });
    });
    
    // Chat functionality
    document.getElementById('sendMessage').addEventListener('click', sendMessage);
    document.getElementById('chatInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
    
    // Quick questions
    document.querySelectorAll('.quick-question').forEach(btn => {
        btn.addEventListener('click', () => {
            const question = btn.getAttribute('data-question');
            document.getElementById('chatInput').value = question;
            sendMessage();
        });
    });
    
    // Cart functionality
    document.getElementById('checkoutBtn').addEventListener('click', openCheckoutModal);
    document.getElementById('closeCart').addEventListener('click', closeCart);
    
    // Modal functionality
    document.getElementById('closeCheckoutModal').addEventListener('click', closeCheckoutModal);
    document.getElementById('closeProductModal').addEventListener('click', closeProductModal);
    
    // Checkout form
    document.getElementById('checkoutForm').addEventListener('submit', submitOrder);
    
    // Product modal quantity controls
    document.getElementById('decreaseQty').addEventListener('click', () => {
        const qtyInput = document.getElementById('productQty');
        if (qtyInput.value > 1) qtyInput.value = parseInt(qtyInput.value) - 1;
    });
    
    document.getElementById('increaseQty').addEventListener('click', () => {
        const qtyInput = document.getElementById('productQty');
        qtyInput.value = parseInt(qtyInput.value) + 1;
    });
    
    document.getElementById('addToCartBtn').addEventListener('click', addToCartFromModal);
}

// Load crowd status
async function loadCrowdStatus() {
    try {
        const response = await fetch('/api/crowd-status');
        const data = await response.json();
        
        updateCrowdDisplay(data);
        updateCrowdChart(data);
        updateRecommendations(data);
        
        // Schedule next update
        setTimeout(loadCrowdStatus, 5000);
    } catch (error) {
        console.error('Error loading crowd status:', error);
    }
}

// Update crowd display
function updateCrowdDisplay(data) {
    document.getElementById('entryCount').textContent = data.entry_count;
    document.getElementById('exitCount').textContent = data.exit_count;
    document.getElementById('totalCount').textContent = data.total_inside;
    
    const totalCard = document.getElementById('totalCard');
    const crowdStatus = document.getElementById('crowdStatus');
    
    if (data.alert_triggered) {
        totalCard.classList.add('alert');
        crowdStatus.textContent = `⚠️ Crowded - Limit: ${data.alert_limit}`;
    } else {
        totalCard.classList.remove('alert');
        crowdStatus.textContent = 'Moderate crowd levels';
    }
}

// Initialize crowd chart
function initializeCrowdChart() {
    const ctx = document.getElementById('crowdChart').getContext('2d');
    crowdChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'People Inside',
                data: [],
                borderColor: '#2196F3',
                backgroundColor: 'rgba(33, 150, 243, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: {
                        color: 'white'
                    }
                }
            },
            scales: {
                x: {
                    ticks: { color: 'white' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                },
                y: {
                    ticks: { color: 'white' },
                    grid: { color: 'rgba(255, 255, 255, 0.1)' }
                }
            }
        }
    });
}

// Update crowd chart
function updateCrowdChart(data) {
    const now = new Date();
    const timeLabel = now.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    crowdChart.data.labels.push(timeLabel);
    crowdChart.data.datasets[0].data.push(data.total_inside);
    
    // Keep only last 24 data points
    if (crowdChart.data.labels.length > 24) {
        crowdChart.data.labels.shift();
        crowdChart.data.datasets[0].data.shift();
    }
    
    crowdChart.update();
}

// Update recommendations
function updateRecommendations(data) {
    const bestTimeCard = document.getElementById('bestTimeCard');
    const bestTimeText = document.getElementById('bestTimeText');
    const parkingCard = document.getElementById('parkingCard');
    const parkingStatus = document.getElementById('parkingStatus');
    
    // Simple recommendation logic
    const currentHour = new Date().getHours();
    let bestTime = '10:00 AM - 12:00 PM';
    
    if (currentHour >= 17 && currentHour <= 19) {
        bestTime = 'Avoid peak hours (5-7 PM)';
        bestTimeCard.style.borderColor = '#f44336';
    } else if (currentHour >= 12 && currentHour <= 16) {
        bestTime = 'Moderate crowd (12-4 PM)';
        bestTimeCard.style.borderColor = '#ff9800';
    } else {
        bestTimeCard.style.borderColor = '#4CAF50';
    }
    
    bestTimeText.textContent = bestTime;
    
    // Parking status based on crowd
    if (data.total_inside > data.alert_limit * 0.8) {
        parkingStatus.textContent = 'Limited';
        parkingCard.style.borderColor = '#f44336';
    } else {
        parkingStatus.textContent = 'Available';
        parkingCard.style.borderColor = '#4CAF50';
    }
}

// Load products
async function loadProducts() {
    try {
        showLoading();
        const response = await fetch('/api/products');
        products = await response.json();
        displayProducts(products);
        hideLoading();
    } catch (error) {
        console.error('Error loading products:', error);
        hideLoading();
    }
}

// Display products
function displayProducts(productsToShow) {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';
    
    productsToShow.forEach(product => {
        const card = createProductCard(product);
        grid.appendChild(card);
    });
}

// Create product card
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card';
    card.innerHTML = `
        <div class="product-image">
            <img src="${product.image || 'https://via.placeholder.com/300x200?text=Product'}" alt="${product.name}">
        </div>
        <div class="product-info">
            <h3 class="product-name">${product.name}</h3>
            <p class="product-description">${product.description}</p>
            <div class="product-price">$${product.price.toFixed(2)}</div>
            <div class="product-actions">
                <button class="add-to-cart" onclick="addToCart('${product._id}', 1)">
                    <i class="fas fa-cart-plus"></i> Add to Cart
                </button>
            </div>
        </div>
    `;
    
    // Add click event for product details
    card.addEventListener('click', (e) => {
        if (!e.target.classList.contains('add-to-cart')) {
            showProductModal(product);
        }
    });
    
    return card;
}

// Filter products
function filterProducts() {
    const searchTerm = document.getElementById('productSearch').value.toLowerCase();
    const activeCategory = document.querySelector('.filter-btn.active').getAttribute('data-category');
    
    const filtered = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm) || 
                            product.description.toLowerCase().includes(searchTerm);
        const matchesCategory = activeCategory === 'all' || product.category === activeCategory;
        
        return matchesSearch && matchesCategory;
    });
    
    displayProducts(filtered);
}

// Show product modal
function showProductModal(product) {
    currentProduct = product;
    
    document.getElementById('productModalTitle').textContent = product.name;
    document.getElementById('productModalImage').src = product.image || 'https://via.placeholder.com/300x200?text=Product';
    document.getElementById('productModalName').textContent = product.name;
    document.getElementById('productModalDescription').textContent = product.description;
    document.getElementById('productModalPrice').textContent = `$${product.price.toFixed(2)}`;
    document.getElementById('productModalCategory').textContent = product.category;
    document.getElementById('productModalStock').textContent = product.stock;
    document.getElementById('productModalExpiry').textContent = new Date(product.expiryDate).toLocaleDateString();
    
    // Ingredients
    const ingredientsContainer = document.getElementById('ingredientsContainer');
    const ingredientsList = document.getElementById('productModalIngredients');
    if (product.ingredients && product.ingredients.length > 0) {
        ingredientsContainer.style.display = 'block';
        ingredientsList.innerHTML = product.ingredients.map(ingredient => `<li>${ingredient}</li>`).join('');
    } else {
        ingredientsContainer.style.display = 'none';
    }
    
    // Allergens
    const allergensContainer = document.getElementById('allergensContainer');
    const allergensSpan = document.getElementById('productModalAllergens');
    if (product.allergens && product.allergens.length > 0) {
        allergensContainer.style.display = 'block';
        allergensSpan.textContent = product.allergens.join(', ');
    } else {
        allergensContainer.style.display = 'none';
    }
    
    document.getElementById('productModal').classList.add('active');
}

// Close product modal
function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
    currentProduct = null;
}

// Add to cart
function addToCart(productId, quantity = 1) {
    const product = products.find(p => p._id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.product._id === productId);
    
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            product: product,
            quantity: quantity
        });
    }
    
    updateCartDisplay();
    showNotification('Product added to cart', `${product.name} has been added to your cart.`);
}

// Add to cart from modal
function addToCartFromModal() {
    if (!currentProduct) return;
    
    const quantity = parseInt(document.getElementById('productQty').value);
    addToCart(currentProduct._id, quantity);
    closeProductModal();
}

// Update cart display
function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    cartItems.innerHTML = '';
    
    let total = 0;
    
    cart.forEach((item, index) => {
        const itemTotal = item.product.price * item.quantity;
        total += itemTotal;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <img src="${item.product.image || 'https://via.placeholder.com/60x60?text=Product'}" class="cart-item-image" alt="${item.product.name}">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.product.name}</div>
                <div class="cart-item-price">$${itemTotal.toFixed(2)}</div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateCartQuantity(${index}, -1)">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateCartQuantity(${index}, 1)">+</button>
                </div>
            </div>
            <button class="quantity-btn" onclick="removeFromCart(${index})">
                <i class="fas fa-trash"></i>
            </button>
        `;
        cartItems.appendChild(cartItem);
    });
    
    cartTotal.textContent = `$${total.toFixed(2)}`;
    
    // Show/hide cart based on items
    const cartSidebar = document.getElementById('cartSidebar');
    if (cart.length > 0) {
        cartSidebar.classList.add('open');
    } else {
        cartSidebar.classList.remove('open');
    }
}

// Update cart quantity
function updateCartQuantity(index, change) {
    const item = cart[index];
    const newQuantity = item.quantity + change;
    
    if (newQuantity <= 0) {
        removeFromCart(index);
    } else {
        item.quantity = newQuantity;
        updateCartDisplay();
    }
}

// Remove from cart
function removeFromCart(index) {
    cart.splice(index, 1);
    updateCartDisplay();
}

// Close cart
function closeCart() {
    document.getElementById('cartSidebar').classList.remove('open');
}

// Open checkout modal
function openCheckoutModal() {
    if (cart.length === 0) {
        showNotification('Empty Cart', 'Please add items to your cart before checkout.');
        return;
    }
    
    const orderSummary = document.getElementById('orderSummary');
    const orderTotal = document.getElementById('orderTotal');
    
    let total = 0;
    let summaryHTML = '';
    
    cart.forEach(item => {
        const itemTotal = item.product.price * item.quantity;
        total += itemTotal;
        summaryHTML += `
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px;">
                <span>${item.product.name} x${item.quantity}</span>
                <span>$${itemTotal.toFixed(2)}</span>
            </div>
        `;
    });
    
    orderSummary.innerHTML = summaryHTML;
    orderTotal.textContent = `$${total.toFixed(2)}`;
    
    document.getElementById('checkoutModal').classList.add('active');
}

// Close checkout modal
function closeCheckoutModal() {
    document.getElementById('checkoutModal').classList.remove('active');
    document.getElementById('checkoutForm').reset();
}

// Set default pickup time
function setDefaultPickupTime() {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30); // 30 minutes from now
    const pickupTime = document.getElementById('pickupTime');
    pickupTime.value = now.toISOString().slice(0, 16);
}

// Submit order
async function submitOrder(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const orderData = {
        customer: {
            name: formData.get('customerName'),
            email: formData.get('customerEmail'),
            phone: formData.get('customerPhone')
        },
        products: cart.map(item => ({
            product: item.product._id,
            quantity: item.quantity,
            price: item.product.price
        })),
        total: cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0),
        pickupTime: new Date(formData.get('pickupTime')),
        specialInstructions: formData.get('specialInstructions')
    };
    
    try {
        showLoading();
        const response = await fetch('/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });
        
        if (response.ok) {
            const order = await response.json();
            showNotification('Order Placed Successfully', `Order #${order.orderNumber} has been placed. Please pick up at ${new Date(order.pickupTime).toLocaleString()}`);
            
            // Clear cart
            cart = [];
            updateCartDisplay();
            closeCheckoutModal();
        } else {
            throw new Error('Failed to place order');
        }
    } catch (error) {
        console.error('Error placing order:', error);
        showNotification('Order Failed', 'There was an error placing your order. Please try again.');
    } finally {
        hideLoading();
    }
}

// Chat functionality
async function sendMessage() {
    const input = document.getElementById('chatInput');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    addChatMessage(message, 'user');
    input.value = '';
    
    try {
        const response = await fetch('/api/chatbot', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: message,
                type: 'user'
            })
        });
        
        const data = await response.json();
        addChatMessage(data.response, 'bot');
    } catch (error) {
        console.error('Error sending message:', error);
        addChatMessage('Sorry, I\'m having trouble connecting right now. Please try again later.', 'bot');
    }
}

// Add chat message
function addChatMessage(message, sender) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const avatar = document.createElement('div');
    avatar.className = 'message-avatar';
    avatar.innerHTML = sender === 'bot' ? '<i class="fas fa-robot"></i>' : '<i class="fas fa-user"></i>';
    
    const content = document.createElement('div');
    content.className = 'message-content';
    content.innerHTML = `<p>${message}</p>`;
    
    messageDiv.appendChild(avatar);
    messageDiv.appendChild(content);
    chatMessages.appendChild(messageDiv);
    
    // Scroll to bottom
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Show notification
function showNotification(title, message) {
    // Create notification element
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: white;
        padding: 20px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        z-index: 3000;
        max-width: 300px;
        animation: slideIn 0.3s ease;
    `;
    
    notification.innerHTML = `
        <h4 style="margin: 0 0 10px 0; color: #667eea;">${title}</h4>
        <p style="margin: 0; color: #666;">${message}</p>
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Show loading
function showLoading() {
    document.getElementById('loadingOverlay').classList.add('active');
}

// Hide loading
function hideLoading() {
    document.getElementById('loadingOverlay').classList.remove('active');
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style); 