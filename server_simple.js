const express = require('express');
const path = require('path');
const http = require('http');
const socketIo = require('socket.io');
const fs = require('fs').promises;
const fsSync = require('fs');
const cors = require('cors');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Serve video files from the project root
app.use('/video', express.static(path.join(__dirname, '.')));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Data storage (local JSON files)
const DATA_DIR = './data';
const CROWD_DATA_FILE = `${DATA_DIR}/crowd_data.json`;
const ALERTS_FILE = `${DATA_DIR}/alerts.json`;
const DETECTIONS_FILE = `${DATA_DIR}/detections.json`;
const PRODUCTS_FILE = `${DATA_DIR}/products.json`;
const ORDERS_FILE = `${DATA_DIR}/orders.json`;
const USERS_FILE = `${DATA_DIR}/users.json`;

// Initialize data directory and files
async function initializeData() {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });
        
        // Initialize crowd data
        if (!await fileExists(CROWD_DATA_FILE)) {
            await fs.writeFile(CROWD_DATA_FILE, JSON.stringify({
                entry_count: 0,
                exit_count: 0,
                total_inside: 0,
                alert_triggered: false,
                timestamp: new Date().toISOString(),
                alert_limit: 50,
                crowd_history: []
            }));
        }
        
        // Initialize alerts
        if (!await fileExists(ALERTS_FILE)) {
            await fs.writeFile(ALERTS_FILE, JSON.stringify([]));
        }
        
        // Initialize detections
        if (!await fileExists(DETECTIONS_FILE)) {
            await fs.writeFile(DETECTIONS_FILE, JSON.stringify([]));
        }
        
        // Initialize products
        if (!await fileExists(PRODUCTS_FILE)) {
            await fs.writeFile(PRODUCTS_FILE, JSON.stringify([
                // Food & Beverages
                {
                    id: 1,
                    name: "Fresh Coffee",
                    category: "Beverages",
                    price: 3.50,
                    stock: 50,
                    description: "Premium Arabica coffee, freshly brewed",
                    image: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=200&h=200&fit=crop",
                    expiryDate: "2024-12-31",
                    brand: "MallHub Coffee",
                    ingredients: "coffee beans, water",
                    allergens: "none"
                },
                {
                    id: 2,
                    name: "Margherita Pizza",
                    category: "Food",
                    price: 12.99,
                    stock: 30,
                    description: "Classic Italian pizza with tomato and mozzarella",
                    image: "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-15",
                    brand: "MallHub Pizza",
                    ingredients: "dough, tomato sauce, mozzarella, basil",
                    allergens: "gluten, dairy"
                },
                {
                    id: 3,
                    name: "Gourmet Burger",
                    category: "Food",
                    price: 15.99,
                    stock: 25,
                    description: "Angus beef burger with premium toppings",
                    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-20",
                    brand: "MallHub Burgers",
                    ingredients: "angus beef, brioche bun, lettuce, tomato, onion, cheese",
                    allergens: "gluten, dairy"
                },
                {
                    id: 4,
                    name: "Vanilla Ice Cream",
                    category: "Dessert",
                    price: 4.50,
                    stock: 40,
                    description: "Creamy vanilla ice cream made with real vanilla",
                    image: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=200&h=200&fit=crop",
                    expiryDate: "2024-02-01",
                    brand: "MallHub Ice Cream",
                    ingredients: "milk, cream, sugar, vanilla extract",
                    allergens: "dairy"
                },
                {
                    id: 5,
                    name: "Garden Salad",
                    category: "Food",
                    price: 9.99,
                    stock: 20,
                    description: "Fresh mixed greens with seasonal vegetables",
                    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-10",
                    brand: "MallHub Fresh",
                    ingredients: "mixed greens, cherry tomatoes, cucumber, carrots, red onion",
                    allergens: "none"
                },
                {
                    id: 6,
                    name: "Berry Smoothie",
                    category: "Beverages",
                    price: 6.50,
                    stock: 35,
                    description: "Refreshing smoothie with mixed berries",
                    image: "https://images.unsplash.com/photo-1505252585461-04db1eb84625?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-25",
                    brand: "MallHub Smoothies",
                    ingredients: "strawberries, blueberries, raspberries, yogurt, honey",
                    allergens: "dairy"
                },
                // Groceries
                {
                    id: 7,
                    name: "Organic Bananas",
                    category: "Groceries",
                    price: 2.99,
                    stock: 100,
                    description: "Fresh organic bananas, perfect for snacking",
                    image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-08",
                    brand: "Fresh Organic",
                    ingredients: "bananas",
                    allergens: "none"
                },
                {
                    id: 8,
                    name: "Whole Grain Bread",
                    category: "Groceries",
                    price: 4.99,
                    stock: 45,
                    description: "Nutritious whole grain bread, freshly baked",
                    image: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-12",
                    brand: "MallHub Bakery",
                    ingredients: "whole wheat flour, water, yeast, salt, honey",
                    allergens: "gluten"
                },
                {
                    id: 9,
                    name: "Fresh Milk",
                    category: "Groceries",
                    price: 3.49,
                    stock: 60,
                    description: "Farm-fresh whole milk, pasteurized",
                    image: "https://images.unsplash.com/photo-1550583724-b2692b85b150?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-15",
                    brand: "Dairy Fresh",
                    ingredients: "whole milk",
                    allergens: "dairy"
                },
                {
                    id: 10,
                    name: "Free Range Eggs",
                    category: "Groceries",
                    price: 5.99,
                    stock: 80,
                    description: "Farm fresh eggs from free-range chickens",
                    image: "https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-20",
                    brand: "Farm Fresh",
                    ingredients: "eggs",
                    allergens: "eggs"
                },
                {
                    id: 11,
                    name: "Organic Spinach",
                    category: "Groceries",
                    price: 3.99,
                    stock: 40,
                    description: "Fresh organic spinach leaves",
                    image: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-10",
                    brand: "Green Organic",
                    ingredients: "spinach",
                    allergens: "none"
                },
                {
                    id: 12,
                    name: "Cherry Tomatoes",
                    category: "Groceries",
                    price: 4.49,
                    stock: 55,
                    description: "Sweet cherry tomatoes, perfect for salads",
                    image: "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-14",
                    brand: "Garden Fresh",
                    ingredients: "cherry tomatoes",
                    allergens: "none"
                },
                {
                    id: 13,
                    name: "Greek Yogurt",
                    category: "Groceries",
                    price: 4.99,
                    stock: 35,
                    description: "Creamy Greek yogurt, high in protein",
                    image: "https://images.unsplash.com/photo-1488477181946-6428a0291777?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-18",
                    brand: "Mediterranean",
                    ingredients: "milk, live cultures",
                    allergens: "dairy"
                },
                {
                    id: 14,
                    name: "Quinoa",
                    category: "Groceries",
                    price: 6.99,
                    stock: 30,
                    description: "Organic quinoa, perfect for healthy meals",
                    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&h=200&fit=crop",
                    expiryDate: "2024-12-31",
                    brand: "Ancient Grains",
                    ingredients: "quinoa",
                    allergens: "none"
                },
                {
                    id: 15,
                    name: "Avocados",
                    category: "Groceries",
                    price: 3.99,
                    stock: 70,
                    description: "Ripe Hass avocados, perfect for guacamole",
                    image: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-16",
                    brand: "Tropical Fresh",
                    ingredients: "avocados",
                    allergens: "none"
                },
                {
                    id: 16,
                    name: "Chicken Breast",
                    category: "Groceries",
                    price: 12.99,
                    stock: 25,
                    description: "Boneless, skinless chicken breast",
                    image: "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-13",
                    brand: "Premium Poultry",
                    ingredients: "chicken breast",
                    allergens: "none"
                },
                {
                    id: 17,
                    name: "Salmon Fillet",
                    category: "Groceries",
                    price: 18.99,
                    stock: 20,
                    description: "Fresh Atlantic salmon fillet",
                    image: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-11",
                    brand: "Ocean Fresh",
                    ingredients: "salmon",
                    allergens: "fish"
                },
                {
                    id: 18,
                    name: "Brown Rice",
                    category: "Groceries",
                    price: 5.99,
                    stock: 40,
                    description: "Organic brown rice, whole grain",
                    image: "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&h=200&fit=crop",
                    expiryDate: "2024-12-31",
                    brand: "Whole Grains",
                    ingredients: "brown rice",
                    allergens: "none"
                },
                {
                    id: 19,
                    name: "Sweet Potatoes",
                    category: "Groceries",
                    price: 3.49,
                    stock: 60,
                    description: "Fresh sweet potatoes, perfect for roasting",
                    image: "https://images.unsplash.com/photo-1596097635121-14b63b7a0c19?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-25",
                    brand: "Root Vegetables",
                    ingredients: "sweet potatoes",
                    allergens: "none"
                },
                {
                    id: 20,
                    name: "Almonds",
                    category: "Groceries",
                    price: 8.99,
                    stock: 50,
                    description: "Raw almonds, great for snacking",
                    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop",
                    expiryDate: "2024-06-30",
                    brand: "Nutty Delights",
                    ingredients: "almonds",
                    allergens: "tree nuts"
                },
                {
                    id: 21,
                    name: "Honey",
                    category: "Groceries",
                    price: 7.99,
                    stock: 30,
                    description: "Pure natural honey, locally sourced",
                    image: "https://images.unsplash.com/photo-1587049352846-4a222e784d38?w=200&h=200&fit=crop",
                    expiryDate: "2025-12-31",
                    brand: "Local Honey",
                    ingredients: "honey",
                    allergens: "none"
                },
                {
                    id: 22,
                    name: "Olive Oil",
                    category: "Groceries",
                    price: 11.99,
                    stock: 35,
                    description: "Extra virgin olive oil, cold pressed",
                    image: "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=200&h=200&fit=crop",
                    expiryDate: "2024-12-31",
                    brand: "Mediterranean Gold",
                    ingredients: "olive oil",
                    allergens: "none"
                },
                {
                    id: 23,
                    name: "Garlic",
                    category: "Groceries",
                    price: 2.99,
                    stock: 80,
                    description: "Fresh garlic bulbs",
                    image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=200&h=200&fit=crop",
                    expiryDate: "2024-02-15",
                    brand: "Fresh Herbs",
                    ingredients: "garlic",
                    allergens: "none"
                },
                {
                    id: 24,
                    name: "Lemons",
                    category: "Groceries",
                    price: 3.99,
                    stock: 90,
                    description: "Fresh lemons, perfect for cooking and drinks",
                    image: "https://images.unsplash.com/photo-1577234286642-fc512a5f8f11?w=200&h=200&fit=crop",
                    expiryDate: "2024-01-20",
                    brand: "Citrus Fresh",
                    ingredients: "lemons",
                    allergens: "none"
                }
            ]));
        }
        
        // Initialize orders
        if (!await fileExists(ORDERS_FILE)) {
            await fs.writeFile(ORDERS_FILE, JSON.stringify([]));
        }
        
        // Initialize users
        if (!await fileExists(USERS_FILE)) {
            await fs.writeFile(USERS_FILE, JSON.stringify([]));
        }
        
        console.log('✅ Data files initialized');
        
        // Set up file watcher for status.json (real-time crowd data)
        setupStatusFileWatcher();
    } catch (error) {
        console.error('❌ Error initializing data:', error);
    }
}

// File watcher for real-time status updates
function setupStatusFileWatcher() {
    try {
        fsSync.watch('status.json', (eventType, filename) => {
            if (eventType === 'change' && filename) {
                // Add a small delay to ensure file is fully written
                setTimeout(() => {
                    fsSync.readFile('status.json', 'utf8', (err, data) => {
                        if (!err && data.trim()) {
                            try {
                                const status = JSON.parse(data);
                                io.emit('crowd_update', status);
                                console.log('📊 Status broadcasted:', status.total_inside, 'people inside');
                            } catch (parseError) {
                                // Silently ignore parsing errors (file might be partially written)
                                // console.log('File being written, skipping parse...');
                            }
                        }
                    });
                }, 100); // 100ms delay
            }
        });
        console.log('👁️  Status file watcher initialized');
    } catch (error) {
        console.log('⚠️  Status file watcher not available (file may not exist yet)');
    }
}

async function fileExists(filePath) {
    try {
        await fs.access(filePath);
        return true;
    } catch {
        return false;
    }
}

// Data reading/writing functions
async function readData(filePath) {
    try {
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${filePath}:`, error);
        return null;
    }
}

async function writeData(filePath, data) {
    try {
        await fs.writeFile(filePath, JSON.stringify(data, null, 2));
        return true;
    } catch (error) {
        console.error(`Error writing ${filePath}:`, error);
        return false;
    }
}

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API Routes
app.get('/api/crowd/current', async (req, res) => {
    try {
        // Always try to read from status.json first (real-time data from Python script)
        try {
            const statusData = await fs.readFile('status.json', 'utf8');
            if (statusData.trim()) {
                const status = JSON.parse(statusData);
                // Ensure consistent data structure
                const crowdData = {
                    entry_count: status.entry_count || 0,
                    exit_count: status.exit_count || 0,
                    total_inside: status.total_inside || 0,
                    alert_triggered: status.alert_triggered || false,
                    timestamp: status.timestamp || new Date().toISOString(),
                    alert_limit: status.alert_limit || 50,
                    crowd_history: status.crowd_history || []
                };
                res.json(crowdData);
                return;
            }
        } catch (statusError) {
            // If status.json doesn't exist or is invalid, fall back to crowd_data.json
            console.log('status.json not available, using crowd_data.json');
        }
        
        const crowdData = await readData(CROWD_DATA_FILE);
        if (!crowdData) {
            // Return consistent mock data if no files exist
            const mockData = {
                entry_count: 0,
                exit_count: 0,
                total_inside: 0,
                alert_triggered: false,
                timestamp: new Date().toISOString(),
                alert_limit: 50,
                crowd_history: []
            };
            res.json(mockData);
        } else {
            res.json(crowdData);
        }
    } catch (error) {
        console.error('Error loading crowd data:', error);
        res.status(500).json({ error: 'Failed to load crowd data' });
    }
});

app.post('/api/crowd/update', async (req, res) => {
    try {
        const crowdData = await readData(CROWD_DATA_FILE) || {};
        const updatedData = {
            ...crowdData,
            ...req.body,
            timestamp: new Date().toISOString()
        };
        
        // Add to history (keep last 24 hours)
        if (!updatedData.crowd_history) {
            updatedData.crowd_history = [];
        }
        updatedData.crowd_history.push({
            total_inside: updatedData.total_inside,
            timestamp: updatedData.timestamp
        });
        
        // Keep only last 144 entries (24 hours with 10-minute intervals)
        if (updatedData.crowd_history.length > 144) {
            updatedData.crowd_history = updatedData.crowd_history.slice(-144);
        }
        
        await writeData(CROWD_DATA_FILE, updatedData);
        
        // Emit to connected clients
        io.emit('crowd_update', updatedData);
        
        res.json(updatedData);
    } catch (error) {
        res.status(500).json({ error: 'Failed to update crowd data' });
    }
});

app.get('/api/alerts', async (req, res) => {
    try {
        const alerts = await readData(ALERTS_FILE) || [];
        const type = req.query.type;
        if (type) {
            const filteredAlerts = alerts.filter(alert => alert.type === type);
            res.json(filteredAlerts);
        } else {
            res.json(alerts);
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to load alerts' });
    }
});

app.post('/api/alerts', async (req, res) => {
    try {
        const alerts = await readData(ALERTS_FILE) || [];
        const newAlert = {
            id: Date.now(),
            ...req.body,
            timestamp: new Date().toISOString(),
            status: req.body.status || 'active'
        };
        alerts.unshift(newAlert);
        await writeData(ALERTS_FILE, alerts);
        
        // Emit to connected clients
        io.emit('security_alert', newAlert);
        
        res.status(201).json(newAlert);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create alert' });
    }
});

app.put('/api/alerts/:id/resolve', async (req, res) => {
    try {
        const alerts = await readData(ALERTS_FILE) || [];
        const alertId = parseInt(req.params.id);
        const alertIndex = alerts.findIndex(alert => alert.id === alertId);
        
        if (alertIndex !== -1) {
            alerts[alertIndex].status = 'resolved';
            alerts[alertIndex].resolvedAt = new Date().toISOString();
            await writeData(ALERTS_FILE, alerts);
            res.json(alerts[alertIndex]);
        } else {
            res.status(404).json({ error: 'Alert not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to resolve alert' });
    }
});

app.put('/api/alerts/:id/dismiss', async (req, res) => {
    try {
        const alerts = await readData(ALERTS_FILE) || [];
        const alertId = parseInt(req.params.id);
        const alertIndex = alerts.findIndex(alert => alert.id === alertId);
        
        if (alertIndex !== -1) {
            alerts[alertIndex].status = 'dismissed';
            alerts[alertIndex].dismissedAt = new Date().toISOString();
            await writeData(ALERTS_FILE, alerts);
            res.json(alerts[alertIndex]);
        } else {
            res.status(404).json({ error: 'Alert not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to dismiss alert' });
    }
});

app.get('/api/detections', async (req, res) => {
    try {
        const detections = await readData(DETECTIONS_FILE) || [];
        res.json(detections);
    } catch (error) {
        res.status(500).json({ error: 'Failed to load detections' });
    }
});

app.post('/api/detections', async (req, res) => {
    try {
        const detections = await readData(DETECTIONS_FILE) || [];
        const newDetection = {
            id: Date.now(),
            ...req.body,
            timestamp: new Date().toISOString()
        };
        detections.unshift(newDetection);
        await writeData(DETECTIONS_FILE, detections);
        
        // Emit to connected clients
        io.emit('thief_detection', newDetection);
        
        res.status(201).json(newDetection);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create detection' });
    }
});

app.get('/api/products', async (req, res) => {
    try {
        const products = await readData(PRODUCTS_FILE) || [];
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Failed to load products' });
    }
});

app.get('/api/products/:id', async (req, res) => {
    try {
        const products = await readData(PRODUCTS_FILE) || [];
        const product = products.find(p => p.id == req.params.id);
        if (product) {
            res.json(product);
        } else {
            res.status(404).json({ error: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to load product' });
    }
});

app.post('/api/products', async (req, res) => {
    try {
        const products = await readData(PRODUCTS_FILE) || [];
        const newProduct = {
            id: Date.now(),
            ...req.body,
            createdAt: new Date().toISOString()
        };
        products.push(newProduct);
        await writeData(PRODUCTS_FILE, products);
        res.status(201).json(newProduct);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create product' });
    }
});

app.put('/api/products/:id', async (req, res) => {
    try {
        const products = await readData(PRODUCTS_FILE) || [];
        const productId = parseInt(req.params.id);
        const productIndex = products.findIndex(p => p.id === productId);
        
        if (productIndex !== -1) {
            products[productIndex] = {
                ...products[productIndex],
                ...req.body,
                updatedAt: new Date().toISOString()
            };
            await writeData(PRODUCTS_FILE, products);
            res.json(products[productIndex]);
        } else {
            res.status(404).json({ error: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to update product' });
    }
});

app.delete('/api/products/:id', async (req, res) => {
    try {
        const products = await readData(PRODUCTS_FILE) || [];
        const productId = parseInt(req.params.id);
        const filteredProducts = products.filter(p => p.id !== productId);
        
        if (filteredProducts.length < products.length) {
            await writeData(PRODUCTS_FILE, filteredProducts);
            res.json({ message: 'Product deleted successfully' });
        } else {
            res.status(404).json({ error: 'Product not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete product' });
    }
});

app.get('/api/orders', async (req, res) => {
    try {
        const orders = await readData(ORDERS_FILE) || [];
        const status = req.query.status;
        if (status) {
            const filteredOrders = orders.filter(order => order.status === status);
            res.json(filteredOrders);
        } else {
            res.json(orders);
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to load orders' });
    }
});

app.get('/api/orders/:id', async (req, res) => {
    try {
        const orders = await readData(ORDERS_FILE) || [];
        const order = orders.find(o => o.id == req.params.id);
        if (order) {
            res.json(order);
        } else {
            res.status(404).json({ error: 'Order not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to load order' });
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const orders = await readData(ORDERS_FILE) || [];
        const newOrder = {
            id: Date.now(),
            ...req.body,
            status: 'pending',
            createdAt: new Date().toISOString()
        };
        orders.unshift(newOrder);
        await writeData(ORDERS_FILE, orders);
        
        // Emit to connected clients
        io.emit('new_order', newOrder);
        
        res.status(201).json(newOrder);
    } catch (error) {
        res.status(500).json({ error: 'Failed to create order' });
    }
});

app.put('/api/orders/:id', async (req, res) => {
    try {
        const orders = await readData(ORDERS_FILE) || [];
        const orderId = parseInt(req.params.id);
        const orderIndex = orders.findIndex(o => o.id === orderId);
        
        if (orderIndex !== -1) {
            orders[orderIndex] = {
                ...orders[orderIndex],
                ...req.body,
                updatedAt: new Date().toISOString()
            };
            await writeData(ORDERS_FILE, orders);
            res.json(orders[orderIndex]);
        } else {
            res.status(404).json({ error: 'Order not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to update order' });
    }
});

// Analytics endpoints
app.get('/api/analytics/crowd', async (req, res) => {
    try {
        const crowdData = await readData(CROWD_DATA_FILE);
        const history = crowdData?.crowd_history || [];
        
        // Generate hourly data for the last 24 hours
        const hourlyData = [];
        const now = new Date();
        
        for (let i = 23; i >= 0; i--) {
            const hour = new Date(now.getTime() - i * 60 * 60 * 1000);
            const hourStr = hour.getHours() + ':00';
            
            // Find data for this hour or use average
            const hourData = history.filter(h => {
                const dataTime = new Date(h.timestamp);
                return dataTime.getHours() === hour.getHours() && 
                       dataTime.getDate() === hour.getDate();
            });
            
            const average = hourData.length > 0 
                ? hourData.reduce((sum, h) => sum + h.total_inside, 0) / hourData.length
                : Math.floor(Math.random() * 50) + 20;
            
            hourlyData.push({
                hour: hourStr,
                crowd: Math.round(average)
            });
        }
        
        res.json({
            hourly: hourlyData,
            current: crowdData?.total_inside || 0,
            peak: Math.max(...hourlyData.map(h => h.crowd))
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to load crowd analytics' });
    }
});

app.get('/api/analytics/orders', async (req, res) => {
    try {
        const orders = await readData(ORDERS_FILE) || [];
        
        // Daily revenue for the last 7 days
        const dailyRevenue = [];
        const now = new Date();
        
        for (let i = 6; i >= 0; i--) {
            const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
            const dateStr = date.toISOString().split('T')[0];
            
            const dayOrders = orders.filter(o => {
                const orderDate = new Date(o.createdAt || o.timestamp);
                return orderDate.toISOString().split('T')[0] === dateStr;
            });
            
            const revenue = dayOrders.reduce((sum, o) => sum + (o.total || 0), 0);
            dailyRevenue.push({
                date: dateStr,
                revenue: revenue,
                orders: dayOrders.length
            });
        }
        
        res.json({
            daily: dailyRevenue,
            total: orders.length,
            totalRevenue: orders.reduce((sum, o) => sum + (o.total || 0), 0)
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to load order analytics' });
    }
});

// Nearby branches endpoint (mock data)
app.get('/api/branches/nearby', async (req, res) => {
    try {
        const { lat, lng } = req.query;
        
        // Mock nearby branches data
        const branches = [
            {
                id: 1,
                name: 'Walmart Downtown',
                distance: '2.3 km',
                crowdLevel: 35,
                status: 'better',
                address: '123 Main St, Downtown',
                lat: parseFloat(lat) + 0.02,
                lng: parseFloat(lng) + 0.01
            },
            {
                id: 2,
                name: 'Walmart Westside',
                distance: '4.1 km',
                crowdLevel: 65,
                status: 'worse',
                address: '456 West Ave, Westside',
                lat: parseFloat(lat) - 0.03,
                lng: parseFloat(lng) - 0.02
            },
            {
                id: 3,
                name: 'Walmart Eastside',
                distance: '5.8 km',
                crowdLevel: 25,
                status: 'better',
                address: '789 East Blvd, Eastside',
                lat: parseFloat(lat) + 0.04,
                lng: parseFloat(lng) - 0.03
            }
        ];
        
        res.json(branches);
    } catch (error) {
        res.status(500).json({ error: 'Failed to load nearby branches' });
    }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);
    
    socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
    });
    
    socket.on('join_admin', () => {
        socket.join('admin');
        console.log('Admin joined:', socket.id);
    });
    
    socket.on('join_user', () => {
        socket.join('user');
        console.log('User joined:', socket.id);
    });
});

// Start server
async function startServer() {
    await initializeData();
    
    server.listen(PORT, () => {
        console.log(`🚀 Server running on http://localhost:${PORT}`);
        console.log(`📊 Admin panel: http://localhost:${PORT}/admin`);
        console.log(`🔗 API health: http://localhost:${PORT}/api/health`);
    });
}

startServer().catch(console.error); 