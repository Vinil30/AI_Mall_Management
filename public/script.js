// Global variables
let products = [];
let cart = [];
let currentCategory = 'all';
let crowdData = null;

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
});

async function initializeApp() {
    try {
        await Promise.all([
            loadProducts(),
            loadCrowdData(),
            setupSocketConnection()
        ]);
        
        setupEventListeners();
        updateUI();
    } catch (error) {
        console.error('Error initializing app:', error);
    }
}

// Load products from the backend
async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        if (!response.ok) throw new Error('Failed to load products');
        
        products = await response.json();
        displayProducts();
    } catch (error) {
        console.error('Error loading products:', error);
        // Fallback to mock data if API fails
        products = getMockProducts();
        displayProducts();
    }
}

// Load crowd data from the backend
async function loadCrowdData() {
    try {
        const response = await fetch('/api/crowd/current');
        if (!response.ok) throw new Error('Failed to load crowd data');
        
        crowdData = await response.json();
        updateCrowdDisplay();
    } catch (error) {
        console.error('Error loading crowd data:', error);
        // Use default data if API fails
        crowdData = {
            total_inside: 0,
            entry_count: 0,
            exit_count: 0,
            alert_triggered: false,
            timestamp: new Date().toISOString()
        };
        updateCrowdDisplay();
    }
}

// Setup Socket.IO connection for real-time updates
function setupSocketConnection() {
    const socket = io();
    
    socket.on('crowd_update', function(data) {
        crowdData = data;
        updateCrowdDisplay();
    });
    
    socket.on('new_order', function(order) {
        showNotification('New order received!', 'success');
    });
    
    socket.on('security_alert', function(alert) {
        // showNotification('Security alert: ' + alert.message, 'warning');
    });
}

// Setup event listeners
function setupEventListeners() {
    console.log('Setting up event listeners...');
    
    // Navigation links
    const navLinks = document.querySelectorAll('.nav-link');
    console.log('Found nav links:', navLinks.length);
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const section = this.getAttribute('data-section');
            console.log('Nav link clicked:', section);
            showSection(section);
        });
    });
    
    // Category tabs
    document.querySelectorAll('.category-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            currentCategory = this.dataset.category;
            
            // Update active tab
            document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
            this.classList.add('active');
            
            displayProducts();
        });
    });
    
    // Location form
    const locationForm = document.getElementById('locationForm');
    if (locationForm) {
        locationForm.addEventListener('submit', handleLocationSubmit);
    }
    
    // Chat form
    const chatForm = document.getElementById('chatForm');
    if (chatForm) {
        chatForm.addEventListener('submit', handleChatSubmit);
    }
    
    // Chat input
    const chatInput = document.getElementById('chatInput');
    const sendMessageBtn = document.getElementById('sendMessage');
    
    if (chatInput && sendMessageBtn) {
        sendMessageBtn.addEventListener('click', handleChatSubmit);
        chatInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                handleChatSubmit(e);
            }
        });
    }
    
    // Location search
    const locationInput = document.getElementById('locationInput');
    if (locationInput) {
        locationInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                findNearbyStores();
            }
        });
    }
}

// Show specific section and hide others
function showSection(sectionName) {
    console.log('Switching to section:', sectionName);
    
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
        
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        const activeLink = document.querySelector(`[data-section="${sectionName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }
        
        // Load section-specific data
        switch (sectionName) {
            case 'shop':
                displayProducts();
                break;
            case 'crowd':
                updateCrowdDisplay();
                break;
            case 'location':
                // Initialize location services
                break;
            case 'chat':
                // Initialize chat
                break;
        }
        
        console.log('Section switched successfully');
    } else {
        console.error('Section not found:', sectionName);
    }
}

// Scroll to section (for hero buttons)
function scrollToSection(sectionName) {
    showSection(sectionName);
    const section = document.getElementById(sectionName);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
}

// Display products based on current category
function displayProducts() {
    const productsGrid = document.getElementById('productsGrid');
    if (!productsGrid) return;
    
    const filteredProducts = currentCategory === 'all' 
        ? products 
        : products.filter(product => product.category === currentCategory);
    
    productsGrid.innerHTML = filteredProducts.map(product => `
        <div class="product-card fade-in-up">
            <div class="product-image">
                ${product.image.startsWith('http') 
                    ? `<img src="${product.image}" alt="${product.name}" loading="lazy">`
                    : `<span style="font-size: 4rem;">${product.image}</span>`
                }
            </div>
            <div class="product-info">
                <h3 class="product-name">${product.name}</h3>
                <p class="product-description">${product.description}</p>
                <div class="product-meta">
                    <span class="product-price">$${product.price.toFixed(2)}</span>
                    <span class="product-stock">${product.stock} in stock</span>
                </div>
                <div class="product-actions">
                    <div class="quantity-selector">
                        <button class="quantity-btn" onclick="updateQuantity(${product.id}, -1)">-</button>
                        <span class="quantity-display" id="quantity-${product.id}">1</span>
                        <button class="quantity-btn" onclick="updateQuantity(${product.id}, 1)">+</button>
                    </div>
                    <button class="add-to-cart-btn" onclick="addToCart(${product.id})" ${product.stock === 0 ? 'disabled' : ''}>
                        <i class="fas fa-shopping-cart"></i>
                        ${product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Update quantity for a product
function updateQuantity(productId, change) {
    const quantityDisplay = document.getElementById(`quantity-${productId}`);
    if (!quantityDisplay) return;
    
    let currentQuantity = parseInt(quantityDisplay.textContent) || 1;
    currentQuantity = Math.max(1, currentQuantity + change);
    quantityDisplay.textContent = currentQuantity;
}

// Add product to cart
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const quantityDisplay = document.getElementById(`quantity-${productId}`);
    const quantity = parseInt(quantityDisplay.textContent) || 1;
    
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            ...product,
            quantity: quantity
        });
    }
    
    // Reset quantity display
    quantityDisplay.textContent = '1';
    
    updateCartDisplay();
    showNotification(`${product.name} added to cart!`, 'success');
}

// Location services functions
function getCurrentLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                document.getElementById('currentLocation').textContent = 'Location Found';
                findNearbyStores(lat, lng);
            },
            function(error) {
                console.error('Error getting location:', error);
                showNotification('Unable to get your location. Please enter your address manually.', 'warning');
            }
        );
    } else {
        showNotification('Geolocation is not supported by this browser.', 'warning');
    }
}

function findNearbyStores(lat = null, lng = null) {
    const locationInput = document.getElementById('locationInput');
    const resultsCount = document.getElementById('resultsCount');
    const branchesGrid = document.getElementById('branchesGrid');
    
    if (!locationInput || !resultsCount || !branchesGrid) return;
    
    const address = locationInput.value.trim();
    
    if (!address && !lat && !lng) {
        showNotification('Please enter an address or use current location.', 'warning');
        return;
    }
    
    // Show loading state
    resultsCount.textContent = 'Searching...';
    branchesGrid.innerHTML = '<div class="loading">Searching for nearby stores...</div>';
    
    // Simulate API call with mock data
    setTimeout(() => {
        const mockStores = [
            {
                name: 'Walmart Supercenter',
                address: '123 Main St, Downtown',
                distance: '0.5 miles',
                crowd: 'Low',
                hours: '6:00 AM - 11:00 PM'
            },
            {
                name: 'Walmart Neighborhood Market',
                address: '456 Oak Ave, Midtown',
                distance: '1.2 miles',
                crowd: 'Medium',
                hours: '7:00 AM - 10:00 PM'
            },
            {
                name: 'Walmart Express',
                address: '789 Pine Rd, Uptown',
                distance: '2.1 miles',
                crowd: 'High',
                hours: '6:00 AM - 12:00 AM'
            }
        ];
        
        displayNearbyStores(mockStores);
    }, 1000);
}

function displayNearbyStores(stores) {
    const resultsCount = document.getElementById('resultsCount');
    const branchesGrid = document.getElementById('branchesGrid');
    
    if (!resultsCount || !branchesGrid) return;
    
    resultsCount.textContent = `${stores.length} stores found`;
    
    branchesGrid.innerHTML = stores.map(store => `
        <div class="branch-card">
            <h4 class="branch-name">${store.name}</h4>
            <p class="branch-info">${store.address}</p>
            <p class="branch-info">Hours: ${store.hours}</p>
            <p class="branch-distance">${store.distance} • Crowd: ${store.crowd}</p>
        </div>
    `).join('');
}

// Chat functions
function askAI(question) {
    const chatInput = document.getElementById('chatInput');
    if (chatInput) {
        chatInput.value = question;
        handleChatSubmit();
    }
}

function handleChatSubmit(event) {
    if (event) event.preventDefault();
    
    const chatInput = document.getElementById('chatInput');
    const message = chatInput ? chatInput.value.trim() : '';
    
    if (!message) return;
    
    // Add user message
    addChatMessage(message, 'user');
    
    // Clear input
    if (chatInput) chatInput.value = '';
    
    // Generate AI response
    setTimeout(() => {
        const response = generateAIResponse(message);
        addChatMessage(response, 'bot');
    }, 1000);
}

function addChatMessage(message, sender) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-${sender === 'user' ? 'user' : 'robot'}"></i>
        </div>
        <div class="message-content">
            <p>${message}</p>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function generateAIResponse(userMessage) {
    const message = userMessage.toLowerCase();
    
    if (message.includes('crowd') || message.includes('people')) {
        const crowd = crowdData ? crowdData.total_inside : 0;
        return `Current crowd level: ${crowd} people inside. It's a ${crowd < 20 ? 'great' : crowd < 50 ? 'moderate' : 'busy'} time to visit!`;
    } else if (message.includes('store') && message.includes('location')) {
        return "I can help you find nearby Walmart stores. Use the 'Find Stores' section to search for locations near you.";
    } else if (message.includes('food') && message.includes('deal')) {
        return "Check out our current food deals in the shopping section! We have great prices on fresh produce and prepared meals.";
    } else if (message.includes('hour') || message.includes('time')) {
        return "Most Walmart stores are open from 6:00 AM to 11:00 PM. Some locations may have different hours - check the store locator for specific times.";
    } else if (message.includes('order') || message.includes('pickup')) {
        return "You can place orders for pickup in the shopping section. Orders are typically ready in 15-20 minutes!";
    } else {
        return "I'm here to help with your shopping needs! You can ask me about crowd levels, store locations, food deals, store hours, or placing orders.";
    }
}

// Cart functions
function showCart() {
    const cartModal = document.getElementById('cartModal');
    if (cartModal) {
        cartModal.classList.add('show');
        updateCartDisplay();
    }
}

function closeCart() {
    const cartModal = document.getElementById('cartModal');
    if (cartModal) {
        cartModal.classList.remove('show');
    }
}

function checkout() {
    if (cart.length === 0) {
        showNotification('Your cart is empty!', 'warning');
        return;
    }
    
    // Simulate checkout process
    showNotification('Processing your order...', 'info');
    
    setTimeout(() => {
        const orderNumber = Math.floor(Math.random() * 10000) + 1000;
        document.getElementById('orderNumber').textContent = orderNumber;
        
        const orderItems = document.getElementById('orderItems');
        const orderTotal = document.getElementById('orderTotal');
        
        if (orderItems && orderTotal) {
            orderItems.innerHTML = cart.map(item => `
                <div class="order-item">
                    <span>${item.name} x${item.quantity}</span>
                    <span>$${(item.price * item.quantity).toFixed(2)}</span>
                </div>
            `).join('');
            
            const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            orderTotal.textContent = `$${total.toFixed(2)}`;
        }
        
        closeCart();
        document.getElementById('orderModal').classList.add('show');
        
        // Clear cart
        cart = [];
        updateCartDisplay();
    }, 2000);
}

function closeOrderModal() {
    const orderModal = document.getElementById('orderModal');
    if (orderModal) {
        orderModal.classList.remove('show');
    }
}

// Update cart display
function updateCartDisplay() {
    const cartItems = document.getElementById('cartItems');
    const cartCount = document.getElementById('cartCount');
    const cartTotal = document.getElementById('cartTotal');
    
    if (!cartItems || !cartCount || !cartTotal) return;
    
    // Update cart count
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = totalItems;
    
    // Update cart items
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">
                ${item.image.startsWith('http') 
                    ? `<img src="${item.image}" alt="${item.name}">`
                    : `<span>${item.image}</span>`
                }
            </div>
            <div class="cart-item-details">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-price">$${item.price.toFixed(2)}</div>
            </div>
            <div class="cart-item-quantity">
                <button class="quantity-btn" onclick="updateCartQuantity(${item.id}, -1)">-</button>
                <span>${item.quantity}</span>
                <button class="quantity-btn" onclick="updateCartQuantity(${item.id}, 1)">+</button>
            </div>
            <button class="quantity-btn" onclick="removeFromCart(${item.id})" style="background: #dc3545; color: white;">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
    
    // Update total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = `$${total.toFixed(2)}`;
}

// Update cart item quantity
function updateCartQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (!item) return;
    
    item.quantity = Math.max(1, item.quantity + change);
    updateCartDisplay();
}

// Remove item from cart
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartDisplay();
    showNotification('Item removed from cart', 'info');
}

// Update crowd display
function updateCrowdDisplay() {
    if (!crowdData) return;
    
    // Dashboard quick stats
    const crowdNumber = document.getElementById('crowdNumber');
    const crowdStatus = document.getElementById('crowdStatus');
    const crowdDescription = document.getElementById('crowdDescription');
    if (crowdNumber) {
        crowdNumber.textContent = crowdData.total_inside || 0;
    }
    if (crowdStatus && crowdDescription) {
        const total = crowdData.total_inside || 0;
        let status, description, color;
        if (total < 20) {
            status = 'Low Crowd';
            description = 'Perfect time to visit! Minimal wait times and plenty of space.';
            color = '#28a745';
        } else if (total < 50) {
            status = 'Medium Crowd';
            description = 'Moderate activity. Consider visiting during off-peak hours for a better experience.';
            color = '#ffc107';
        } else {
            status = 'High Crowd';
            description = 'Very busy! Consider visiting later or check our other locations for better availability.';
            color = '#dc3545';
        }
        crowdStatus.textContent = status;
        crowdStatus.style.color = color;
        crowdDescription.textContent = description;
    }

    // Large crowd monitor section
    const crowdNumberLarge = document.getElementById('crowdNumberLarge');
    const crowdStatusBadge = document.getElementById('crowdStatusBadge');
    const entryCount = document.getElementById('entryCount');
    const exitCount = document.getElementById('exitCount');
    const lastUpdated = document.getElementById('lastUpdated');
    const crowdRecommendationDetailed = document.getElementById('crowdRecommendationDetailed');
    if (crowdNumberLarge) crowdNumberLarge.textContent = crowdData.total_inside || 0;
    if (entryCount) entryCount.textContent = crowdData.entry_count || 0;
    if (exitCount) exitCount.textContent = crowdData.exit_count || 0;
    if (lastUpdated) lastUpdated.textContent = crowdData.timestamp ? new Date(crowdData.timestamp).toLocaleTimeString() : 'Just now';
    if (crowdStatusBadge) {
        const total = crowdData.total_inside || 0;
        let badge = 'Low', badgeColor = '#28a745';
        if (total < 20) {
            badge = 'Low'; badgeColor = '#28a745';
        } else if (total < 50) {
            badge = 'Medium'; badgeColor = '#ffc107';
        } else {
            badge = 'High'; badgeColor = '#dc3545';
        }
        crowdStatusBadge.textContent = badge;
        crowdStatusBadge.style.backgroundColor = badgeColor;
        crowdStatusBadge.style.color = '#fff';
    }
    if (crowdRecommendationDetailed) {
        const total = crowdData.total_inside || 0;
        let recommendation = '';
        if (total < 20) {
            recommendation = 'Perfect time to visit! Crowd levels are low and comfortable.';
        } else if (total < 50) {
            recommendation = 'Moderate crowd. Consider visiting during off-peak hours.';
        } else {
            recommendation = 'Very busy! Consider visiting later or check other locations.';
        }
        crowdRecommendationDetailed.textContent = recommendation;
    }
}

// Handle location form submission
async function handleLocationSubmit(event) {
    event.preventDefault();
    
    const locationInput = document.getElementById('locationInput');
    const location = locationInput.value.trim();
    
    if (!location) {
        showNotification('Please enter a location', 'error');
        return;
    }
    
    try {
        // Simulate finding nearby branches
        const branches = await findNearbyBranches(location);
        displayNearbyBranches(branches);
        showNotification('Found nearby branches!', 'success');
    } catch (error) {
        console.error('Error finding branches:', error);
        showNotification('Error finding nearby branches', 'error');
    }
}

// Handle chat form submission
async function handleChatSubmit(event) {
    event.preventDefault();
    
    const chatInput = document.getElementById('chatInput');
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    // Add user message to chat
    addChatMessage(message, 'user');
    chatInput.value = '';
    
    // Simulate AI response
    setTimeout(() => {
        const response = generateAIResponse(message);
        addChatMessage(response, 'bot');
    }, 1000);
}

// Add message to chat
function addChatMessage(message, sender) {
    const chatMessages = document.getElementById('chatMessages');
    if (!chatMessages) return;
    
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    messageDiv.innerHTML = `
        <div class="message-content">
            ${message}
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Generate AI response
function generateAIResponse(message) {
    const responses = {
        'hello': 'Hello! How can I help you today? I can assist with crowd information, product recommendations, or general mall inquiries.',
        'crowd': 'The current crowd level is ' + (crowdData?.total_inside || 0) + ' people. ' + 
                (crowdData?.total_inside < 30 ? 'It\'s a great time to visit!' : 'Consider visiting during off-peak hours.'),
        'products': 'We have a wide variety of products including fresh food, beverages, groceries, and desserts. What are you looking for?',
        'hours': 'Our mall is open from 9 AM to 10 PM daily. Peak hours are typically 12-2 PM and 6-8 PM.',
        'parking': 'We have free parking available on all levels. The main entrance is on the ground floor.',
        'help': 'I can help you with:\n• Crowd information and recommendations\n• Product availability and pricing\n• Store hours and locations\n• General mall information\nWhat would you like to know?'
    };
    
    const lowerMessage = message.toLowerCase();
    
    for (const [key, response] of Object.entries(responses)) {
        if (lowerMessage.includes(key)) {
            return response;
        }
    }
    
    return 'I\'m here to help! You can ask me about crowd levels, products, store hours, or any other mall-related questions.';
}

// Find nearby branches (simulated)
async function findNearbyBranches(location) {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    return [
        {
            name: 'MallHub Downtown',
            address: '123 Main St, Downtown',
            distance: '0.5 miles',
            crowd: 'Low',
            status: 'Open'
        },
        {
            name: 'MallHub Westside',
            address: '456 West Ave, Westside',
            distance: '2.1 miles',
            crowd: 'Medium',
            status: 'Open'
        },
        {
            name: 'MallHub Eastside',
            address: '789 East Blvd, Eastside',
            distance: '3.8 miles',
            crowd: 'Low',
            status: 'Open'
        }
    ];
}

// Display nearby branches
function displayNearbyBranches(branches) {
    const branchesContainer = document.getElementById('nearbyBranches');
    if (!branchesContainer) return;
    
    branchesContainer.innerHTML = branches.map(branch => `
        <div class="branch-card">
            <div class="branch-name">${branch.name}</div>
            <div class="branch-info">${branch.address}</div>
            <div class="branch-distance">${branch.distance} away • ${branch.crowd} crowd</div>
        </div>
    `).join('');
}

// Show notification
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    if (!container) return;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="${iconMap[type] || iconMap.info}"></i>
        <div class="notification-content">
            <p>${message}</p>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(notification);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Update UI
function updateUI() {
    updateCartDisplay();
    updateCrowdDisplay();
}

// Mock products for fallback
function getMockProducts() {
    return [
        {
            id: 1,
            name: "Fresh Coffee",
            category: "Beverages",
            price: 3.50,
            stock: 50,
            description: "Premium Arabica coffee, freshly brewed",
            image: "☕"
        },
        {
            id: 2,
            name: "Margherita Pizza",
            category: "Food",
            price: 12.99,
            stock: 30,
            description: "Classic Italian pizza with tomato and mozzarella",
            image: "🍕"
        }
    ];
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);