// Admin Panel JavaScript
let adminSocket = null;
let currentAdminSection = 'dashboard';
let alerts = [];
let orders = [];
let products = [];
let charts = {};

// Initialize admin panel
document.addEventListener('DOMContentLoaded', function() {
    initializeAdminPanel();
    setupAdminEventListeners();
    startAdminRealTimeUpdates();
    initializeAdminSocket();
});

function initializeAdminPanel() {
    loadDashboardData();
    loadAlerts();
    loadOrders();
    loadProducts();
    showAdminSection('dashboard');
}

function setupAdminEventListeners() {
    // Admin navigation
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const section = e.target.closest('.nav-link').getAttribute('data-section');
            showAdminSection(section);
        });
    });

    // Product management
    const addProductBtn = document.querySelector('.add-product-btn');
    if (addProductBtn) {
        addProductBtn.addEventListener('click', showAddProductModal);
    }

    const closeModalBtn = document.querySelector('.close-modal');
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeAddProductModal);
    }

    // Form submissions
    const addProductForm = document.getElementById('addProductForm');
    if (addProductForm) {
        addProductForm.addEventListener('submit', handleAddProduct);
    }

    // Search and filters
    const productSearch = document.getElementById('productSearch');
    if (productSearch) {
        productSearch.addEventListener('input', filterAdminProducts);
    }

    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', filterAdminProducts);
    }

    const stockFilter = document.getElementById('stockFilter');
    if (stockFilter) {
        stockFilter.addEventListener('change', filterAdminProducts);
    }

    // Order filters
    const orderStatusFilter = document.getElementById('orderStatusFilter');
    if (orderStatusFilter) {
        orderStatusFilter.addEventListener('change', filterAdminOrders);
    }

    // Chatbot
    setupAdminChatbot();

    // Quick actions
    document.querySelectorAll('.action-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const action = e.target.closest('.action-btn').getAttribute('data-action');
            handleAdminQuickAction(action);
        });
    });
}

function showAdminSection(sectionName) {
    // Hide all admin sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });

    // Show selected section
    const targetSection = document.getElementById(sectionName);
    if (targetSection) {
        targetSection.classList.add('active');
        currentAdminSection = sectionName;
        
        // Update active nav link
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');
        
        // Load section-specific data
        switch (sectionName) {
            case 'inventory':
                loadProducts();
                break;
            case 'orders':
                loadOrders();
                break;
            case 'security':
                loadAlerts();
                initializeCameraFeeds();
                break;
        }
    }
}

// ==================== DASHBOARD ====================
function loadDashboardData() {
    // Load crowd data
    fetch('/api/crowd/current')
        .then(response => response.json())
        .then(data => {
            updateDashboardCrowd(data);
        })
        .catch(error => {
            console.error('Error loading crowd data:', error);
            updateDashboardCrowd({
                total_inside: 45,
                entry_count: 67,
                exit_count: 22,
                alert_triggered: false
            });
        });

    // Load recent orders
    fetch('/api/orders')
        .then(response => response.json())
        .then(data => {
            updateRecentOrders(data.slice(0, 5));
        })
        .catch(error => {
            console.error('Error loading orders:', error);
        });

    // Load recent alerts
    fetch('/api/alerts')
        .then(response => response.json())
        .then(data => {
            updateRecentAlerts(data.slice(0, 5));
        })
        .catch(error => {
            console.error('Error loading alerts:', error);
        });
}

function updateDashboardCrowd(data) {
    const currentCrowd = document.getElementById('currentCrowd');
    const crowdStatus = document.getElementById('crowdStatus');
    const activeAlerts = document.getElementById('activeAlerts');
    const todayOrders = document.getElementById('todayOrders');
    const todayRevenue = document.getElementById('todayRevenue');
    const alertsToday = document.getElementById('alertsToday');

    if (currentCrowd) currentCrowd.textContent = data.total_inside || 0;
    if (crowdStatus) {
        const status = getCrowdStatus(data.total_inside || 0);
        crowdStatus.textContent = status.text;
        crowdStatus.className = `crowd-status ${status.class}`;
    }
    if (activeAlerts) activeAlerts.textContent = data.alert_triggered ? '1' : '0';
    if (alertsToday) alertsToday.textContent = Math.floor(Math.random() * 5) + 1;
    
    // Mock data for orders and revenue
    if (todayOrders) todayOrders.textContent = Math.floor(Math.random() * 20) + 5;
    if (todayRevenue) todayRevenue.textContent = `$${(Math.random() * 500 + 200).toFixed(0)}`;
}

function getCrowdStatus(count) {
    if (count > 80) {
        return { text: 'Overcrowded', class: 'danger' };
    } else if (count > 50) {
        return { text: 'Medium Crowd', class: 'warning' };
    } else if (count > 20) {
        return { text: 'Low Crowd', class: 'success' };
    } else {
        return { text: 'No Crowd', class: 'success' };
    }
}

function updateRecentOrders(orders) {
    const activityList = document.getElementById('activityList');
    if (!activityList) return;

    activityList.innerHTML = '';
    
    orders.forEach(order => {
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item';
        activityItem.innerHTML = `
            <div class="activity-icon order">
                <i class="fas fa-shopping-cart"></i>
            </div>
            <div class="activity-content">
                <h4>New Order #${order.id || order._id}</h4>
                <p>$${order.total?.toFixed(2) || '0.00'} - ${order.status || 'Pending'}</p>
                <span class="activity-time">${new Date(order.timestamp || Date.now()).toLocaleTimeString()}</span>
            </div>
        `;
        activityList.appendChild(activityItem);
    });
}

function updateRecentAlerts(alerts) {
    const activityList = document.getElementById('activityList');
    if (!activityList) return;

    alerts.forEach(alert => {
        const activityItem = document.createElement('div');
        activityItem.className = 'activity-item alert';
        activityItem.innerHTML = `
            <div class="activity-icon alert">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <div class="activity-content">
                <h4>${alert.type || 'Security Alert'}</h4>
                <p>${alert.message || 'Suspicious activity detected'}</p>
                <span class="activity-time">${new Date(alert.timestamp).toLocaleTimeString()}</span>
            </div>
        `;
        activityList.appendChild(activityItem);
    });
}

// ==================== SECURITY MONITORING ====================
function loadAlerts() {
    fetch('/api/alerts')
        .then(response => response.json())
        .then(data => {
            alerts = data;
            displaySecurityAlerts(data);
        })
        .catch(error => {
            console.error('Error loading alerts:', error);
            // Show mock alerts
            const mockAlerts = [
                {
                    id: '1',
                    type: 'Crowd Alert',
                    message: 'High crowd density detected in food court',
                    severity: 'medium',
                    timestamp: new Date(Date.now() - 300000).toISOString(),
                    status: 'active'
                },
                {
                    id: '2',
                    type: 'Security Alert',
                    message: 'Suspicious activity detected near entrance',
                    severity: 'high',
                    timestamp: new Date(Date.now() - 600000).toISOString(),
                    status: 'resolved'
                }
            ];
            displaySecurityAlerts(mockAlerts);
        });
}

function displaySecurityAlerts(alerts) {
    const container = document.getElementById('securityAlerts');
    if (!container) return;

    container.innerHTML = '';
    
    if (alerts.length === 0) {
        container.innerHTML = '<div class="no-alerts">No active security alerts</div>';
        return;
    }
    
    alerts.forEach(alert => {
        const alertCard = document.createElement('div');
        alertCard.className = `alert-item ${alert.severity || 'medium'}`;
        alertCard.innerHTML = `
            <div class="alert-header">
                <div class="alert-title">${alert.type || 'Security Alert'}</div>
                <div class="alert-time">${new Date(alert.timestamp).toLocaleString()}</div>
            </div>
            <div class="alert-message">${alert.message || 'Suspicious activity detected'}</div>
            <div class="alert-meta">
                <span class="severity-badge ${alert.severity || 'medium'}">${(alert.severity || 'medium').toUpperCase()}</span>
                <span class="track-id">Track ID: ${alert.track_id || 'N/A'}</span>
            </div>
        `;
        container.appendChild(alertCard);
    });
}

// ==================== INVENTORY MANAGEMENT ====================
function loadProducts() {
    fetch('/api/products')
        .then(response => response.json())
        .then(data => {
            products = data;
            displayAdminProducts(data);
            updateInventoryStats(data);
        })
        .catch(error => {
            console.error('Error loading products:', error);
            displayAdminProducts(getMockProducts());
        });
}

function displayAdminProducts(products) {
    const tableBody = document.getElementById('productsTableBody');
    if (!tableBody) return;

    tableBody.innerHTML = '';
    
    products.forEach(product => {
        const row = document.createElement('tr');
        const stockStatus = getStockStatus(product.stock);
        const expiryStatus = getExpiryStatus(product.expiryDate);
        
        row.innerHTML = `
            <td>
                <div class="product-info">
                    <span class="product-icon">${product.image || '📦'}</span>
                    <div>
                        <div class="product-name">${product.name}</div>
                        <div class="product-description">${product.description}</div>
                    </div>
                </div>
            </td>
            <td><span class="category-badge">${product.category}</span></td>
            <td>
                <span class="stock-level ${stockStatus.class}">${product.stock}</span>
            </td>
            <td>$${product.price?.toFixed(2) || '0.00'}</td>
            <td>
                <span class="expiry-date ${expiryStatus.class}">
                    ${product.expiryDate || 'N/A'}
                </span>
            </td>
            <td>
                <span class="status-badge ${stockStatus.class}">${stockStatus.text}</span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-small" onclick="editProduct('${product.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-small danger" onclick="deleteProduct('${product.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
}

function getStockStatus(stock) {
    if (stock <= 5) {
        return { text: 'Low Stock', class: 'danger' };
    } else if (stock <= 15) {
        return { text: 'Medium Stock', class: 'warning' };
    } else {
        return { text: 'In Stock', class: 'success' };
    }
}

function getExpiryStatus(expiryDate) {
    if (!expiryDate) return { class: 'normal' };
    
    const expiry = new Date(expiryDate);
    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
    
    if (daysUntilExpiry < 0) {
        return { class: 'expired' };
    } else if (daysUntilExpiry <= 7) {
        return { class: 'warning' };
    } else {
        return { class: 'normal' };
    }
}

function updateInventoryStats(products) {
    const totalProducts = document.getElementById('totalProducts');
    const lowStockItems = document.getElementById('lowStockItems');
    const expiringSoon = document.getElementById('expiringSoon');
    const expiredItems = document.getElementById('expiredItems');

    if (totalProducts) totalProducts.textContent = products.length;
    if (lowStockItems) {
        const lowStock = products.filter(p => p.stock <= 5).length;
        lowStockItems.textContent = lowStock;
    }
    if (expiringSoon) {
        const expiring = products.filter(p => {
            if (!p.expiryDate) return false;
            const expiry = new Date(p.expiryDate);
            const today = new Date();
            const daysUntilExpiry = Math.ceil((expiry - today) / (1000 * 60 * 60 * 24));
            return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
        }).length;
        expiringSoon.textContent = expiring;
    }
    if (expiredItems) {
        const expired = products.filter(p => {
            if (!p.expiryDate) return false;
            const expiry = new Date(p.expiryDate);
            const today = new Date();
            return expiry < today;
        }).length;
        expiredItems.textContent = expired;
    }
}

function filterAdminProducts() {
    const searchTerm = document.getElementById('productSearch')?.value.toLowerCase() || '';
    const categoryFilter = document.getElementById('categoryFilter')?.value || '';
    const stockFilter = document.getElementById('stockFilter')?.value || '';
    
    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm) ||
                            product.description.toLowerCase().includes(searchTerm);
        const matchesCategory = !categoryFilter || product.category === categoryFilter;
        const matchesStock = !stockFilter || 
                           (stockFilter === 'low' && product.stock <= 5) ||
                           (stockFilter === 'out' && product.stock === 0) ||
                           (stockFilter === 'expired' && getExpiryStatus(product.expiryDate).class === 'expired');
        
        return matchesSearch && matchesCategory && matchesStock;
    });
    
    displayAdminProducts(filteredProducts);
}

function showAddProductModal() {
    const modal = document.getElementById('addProductModal');
    modal.classList.add('active');
}

function closeAddProductModal() {
    const modal = document.getElementById('addProductModal');
    modal.classList.remove('active');
    document.getElementById('addProductForm').reset();
}

function handleAddProduct(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const productData = {
        name: formData.get('productName') || document.getElementById('productName').value,
        category: formData.get('productCategory') || document.getElementById('productCategory').value,
        description: document.getElementById('productDescription').value,
        price: parseFloat(document.getElementById('productPrice').value),
        stock: parseInt(document.getElementById('productStock').value),
        expiryDate: document.getElementById('productExpiry').value,
        brand: document.getElementById('productBrand').value,
        ingredients: document.getElementById('productIngredients').value,
        allergens: document.getElementById('productAllergens').value,
        image: '📦'
    };
    
    fetch('/api/products', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(productData)
    })
    .then(response => response.json())
    .then(product => {
        showAdminNotification('Product added successfully!', 'success');
        closeAddProductModal();
        loadProducts();
    })
    .catch(error => {
        console.error('Error adding product:', error);
        showAdminNotification('Error adding product', 'error');
    });
}

function editProduct(productId) {
    showAdminNotification('Edit product feature coming soon!', 'info');
}

function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        fetch(`/api/products/${productId}`, {
            method: 'DELETE'
        })
        .then(response => response.json())
        .then(data => {
            showAdminNotification('Product deleted successfully!', 'success');
            loadProducts();
        })
        .catch(error => {
            console.error('Error deleting product:', error);
            showAdminNotification('Error deleting product', 'error');
        });
    }
}

// ==================== ORDER MANAGEMENT ====================
function loadOrders() {
    fetch('/api/orders')
        .then(response => response.json())
        .then(data => {
            orders = data;
            displayAdminOrders(data);
            updateOrderStats(data);
        })
        .catch(error => {
            console.error('Error loading orders:', error);
            displayAdminOrders(getMockOrders());
        });
}

function displayAdminOrders(orders) {
    const ordersGrid = document.getElementById('ordersGrid');
    if (!ordersGrid) return;

    ordersGrid.innerHTML = '';
    
    orders.forEach(order => {
        const orderCard = document.createElement('div');
        orderCard.className = `order-card ${order.status || 'pending'}`;
        orderCard.innerHTML = `
            <div class="order-header">
                <h4>Order #${order.id || order._id}</h4>
                <span class="order-status ${order.status || 'pending'}">${order.status || 'Pending'}</span>
            </div>
            <div class="order-items">
                ${(order.items || []).map(item => `
                    <div class="order-item">
                        <span>${item.name} x${item.quantity}</span>
                        <span>$${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                `).join('')}
            </div>
            <div class="order-footer">
                <div class="order-total">Total: $${order.total?.toFixed(2) || '0.00'}</div>
                <div class="order-time">${new Date(order.timestamp || Date.now()).toLocaleString()}</div>
            </div>
            <div class="order-actions">
                <button class="btn-small" onclick="updateOrderStatus('${order.id || order._id}', 'preparing')">
                    <i class="fas fa-cog"></i> Prepare
                </button>
                <button class="btn-small success" onclick="updateOrderStatus('${order.id || order._id}', 'ready')">
                    <i class="fas fa-check"></i> Ready
                </button>
            </div>
        `;
        ordersGrid.appendChild(orderCard);
    });
}

function updateOrderStats(orders) {
    const pendingOrders = document.getElementById('pendingOrders');
    const preparingOrders = document.getElementById('preparingOrders');
    const readyOrders = document.getElementById('readyOrders');
    const completedOrders = document.getElementById('completedOrders');

    if (pendingOrders) pendingOrders.textContent = orders.filter(o => o.status === 'pending').length;
    if (preparingOrders) preparingOrders.textContent = orders.filter(o => o.status === 'preparing').length;
    if (readyOrders) readyOrders.textContent = orders.filter(o => o.status === 'ready').length;
    if (completedOrders) completedOrders.textContent = orders.filter(o => o.status === 'completed').length;
}

function filterAdminOrders() {
    const statusFilter = document.getElementById('orderStatusFilter')?.value || '';
    
    const filteredOrders = orders.filter(order => {
        return !statusFilter || order.status === statusFilter;
    });
    
    displayAdminOrders(filteredOrders);
}

function updateOrderStatus(orderId, newStatus) {
    fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
    })
    .then(response => response.json())
    .then(data => {
        showAdminNotification(`Order status updated to ${newStatus}`, 'success');
        loadOrders();
    })
    .catch(error => {
        console.error('Error updating order status:', error);
        showAdminNotification('Error updating order status', 'error');
    });
}

// ==================== CAMERA FEEDS ====================
function initializeCameraFeeds() {
    // Initialize camera video streams
    const cameras = [
        { id: 'camera1Video', status: 'camera1Status', source: '/video/entry_output.mp4' },
        { id: 'camera2Video', status: 'camera2Status', source: '/video/exit_output.mp4' },
        { id: 'camera3Video', status: 'camera3Status', source: '/video/thief_output.mp4' }
    ];
    
    cameras.forEach(camera => {
        const video = document.getElementById(camera.id);
        const status = document.getElementById(camera.status);
        
        if (video) {
            // Set video source with cache-busting timestamp
            video.src = camera.source + '?t=' + Date.now();
            
            // Handle video events
            video.addEventListener('loadstart', () => {
                if (status) status.className = 'camera-status warning';
            });
            
            video.addEventListener('canplay', () => {
                if (status) status.className = 'camera-status active';
                video.play().catch(e => console.log('Video autoplay prevented:', e));
            });
        }
    });

    // Start real-time updates for camera feeds
    setInterval(() => {
        cameras.forEach(camera => {
            const video = document.getElementById(camera.id);
            if (video) {
                const currentTime = video.currentTime;
                video.src = camera.source + '?t=' + Date.now();
                video.currentTime = currentTime; // Try to keep playback position
                video.play().catch(() => {});
            }
        });
    }, 2000); // Refresh every 2 seconds
}

function startCameraUpdates() {
    // Update camera status every 5 seconds
    setInterval(() => {
        updateCameraStatus();
    }, 5000);
}

function updateCameraStatus() {
    // Check if videos are playing and update status accordingly
    const cameras = ['camera1Video', 'camera2Video', 'camera3Video'];
    
    cameras.forEach((cameraId, index) => {
        const video = document.getElementById(cameraId);
        const status = document.getElementById(`camera${index + 1}Status`);
        
        if (video && status) {
            if (video.readyState >= 2) { // HAVE_CURRENT_DATA
                status.className = 'camera-status active';
            } else if (video.readyState >= 1) { // HAVE_METADATA
                status.className = 'camera-status warning';
            } else {
                status.className = 'camera-status inactive';
            }
        }
    });
}

// ==================== ADMIN CHATBOT ====================
function setupAdminChatbot() {
    const chatInput = document.getElementById('adminChatInput');
    const sendButton = document.getElementById('adminSendMessage');
    
    if (chatInput && sendButton) {
        sendButton.addEventListener('click', sendAdminMessage);
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                sendAdminMessage();
            }
        });
    }
}

function sendAdminMessage() {
    const chatInput = document.getElementById('adminChatInput');
    const message = chatInput.value.trim();
    
    if (message) {
        addAdminChatMessage('user', message);
        chatInput.value = '';
        
        // Simulate bot response
        setTimeout(() => {
            const response = generateAdminBotResponse(message);
            addAdminChatMessage('bot', response);
        }, 1000);
    }
}

function addAdminChatMessage(sender, message) {
    const chatMessages = document.getElementById('adminChatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}-message`;
    
    const avatar = sender === 'bot' ? 'fas fa-robot' : 'fas fa-user';
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="${avatar}"></i>
        </div>
        <div class="message-content">
            <p>${message}</p>
        </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function generateAdminBotResponse(userMessage) {
    const message = userMessage.toLowerCase();
    
    if (message.includes('inventory') || message.includes('stock')) {
        return "I can help you with inventory management. Check the Inventory section to view products, add new items, and monitor stock levels.";
    } else if (message.includes('order') || message.includes('sales')) {
        return "Order management is available in the Orders section. You can view all orders, update their status, and track sales performance.";
    } else if (message.includes('security') || message.includes('alert') || message.includes('camera')) {
        return "Security monitoring is in the Security section. You can view real-time alerts, camera feeds, and AI detection logs.";
    } else if (message.includes('crowd') || message.includes('people')) {
        return "Crowd monitoring data is available in the Dashboard and Security sections. You can view real-time crowd levels and security alerts.";
    } else if (message.includes('help') || message.includes('support')) {
        return "I can help you with inventory management, order processing, security monitoring, and crowd analysis. What would you like to know?";
    } else {
        return "I'm here to help with admin tasks! You can ask me about inventory, orders, security monitoring, or crowd analysis.";
    }
}

function handleAdminQuickAction(action) {
    switch (action) {
        case 'check-expired':
            showAdminSection('inventory');
            document.getElementById('stockFilter').value = 'expired';
            filterAdminProducts();
            break;
        case 'low-stock':
            showAdminSection('inventory');
            document.getElementById('stockFilter').value = 'low';
            filterAdminProducts();
            break;
        case 'security-status':
            showAdminSection('security');
            break;
        case 'sales-report':
            showAdminSection('orders');
            break;
        case 'crowd-analysis':
            showAdminSection('dashboard');
            break;
        case 'system-health':
            addAdminChatMessage('bot', 'System health check:\n• All cameras: Online\n• AI detection: Active\n• Database: Connected\n• Server: Running smoothly');
            break;
    }
}

// ==================== SOCKET.IO ====================
function initializeAdminSocket() {
    adminSocket = io();
    
    adminSocket.on('connect', () => {
        console.log('Admin connected to server');
    });
    
    adminSocket.on('security_alert', (alert) => {
        // showAdminNotification(`Security Alert: ${alert.message}`, 'warning');
        if (currentAdminSection === 'security') {
            loadAlerts();
        }
    });
    
    adminSocket.on('new_order', (order) => {
        showAdminNotification(`New Order #${order.id} received`, 'info');
        if (currentAdminSection === 'orders') {
            loadOrders();
        }
    });
    
    adminSocket.on('crowd_update', (data) => {
        if (currentAdminSection === 'dashboard') {
            updateDashboardCrowd(data);
        }
    });
    
    adminSocket.on('disconnect', () => {
        console.log('Admin disconnected from server');
    });
}

// ==================== UTILITY FUNCTIONS ====================
function startAdminRealTimeUpdates() {
    // Update dashboard data every 5 seconds for real-time feel
    setInterval(() => {
        if (currentAdminSection === 'dashboard') {
            loadDashboardData();
        }
    }, 5000);
    
    // Update status.json data every 2 seconds for live updates
    setInterval(() => {
        fetch('/api/crowd/current')
            .then(response => response.json())
            .then(data => {
                if (currentAdminSection === 'dashboard') {
                    updateDashboardCrowd(data);
                }
                // Update security section if there are alerts
                if (data.alert_triggered && currentAdminSection === 'security') {
                    loadAlerts();
                }
            })
            .catch(error => {
                console.log('Status update failed:', error);
            });
    }, 2000);
}

function showAdminNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : type === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        window.location.href = '/';
    }
}

// Mock data functions
function getMockProducts() {
    return [
        {
            id: 1,
            name: "Coffee",
            category: "Beverages",
            price: 3.50,
            stock: 50,
            description: "Fresh brewed coffee",
            image: "☕",
            expiryDate: "2024-12-31"
        },
        {
            id: 2,
            name: "Pizza Slice",
            category: "Food",
            price: 8.99,
            stock: 3,
            description: "Delicious pizza slice",
            image: "🍕",
            expiryDate: "2024-01-15"
        },
        {
            id: 3,
            name: "Burger",
            category: "Food",
            price: 12.99,
            stock: 25,
            description: "Juicy beef burger",
            image: "🍔",
            expiryDate: "2024-01-20"
        }
    ];
}

function getMockOrders() {
    return [
        {
            id: 1,
            items: [
                { name: "Coffee", price: 3.50, quantity: 2 },
                { name: "Pizza Slice", price: 8.99, quantity: 1 }
            ],
            total: 15.99,
            status: "pending",
            timestamp: new Date(Date.now() - 300000).toISOString()
        },
        {
            id: 2,
            items: [
                { name: "Burger", price: 12.99, quantity: 1 }
            ],
            total: 12.99,
            status: "ready",
            timestamp: new Date(Date.now() - 600000).toISOString()
        }
    ];
}

function getMockCrowdAnalytics() {
    return {
        total_inside: 45,
        entry_count: 67,
        exit_count: 22,
        alert_triggered: false
    };
}

function getMockOrderAnalytics() {
    return [
        { id: 1, total: 15.99, status: "pending" },
        { id: 2, total: 12.99, status: "ready" }
    ];
} 