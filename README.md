# MallHub - AI-Powered Mall Management System

A comprehensive mall management system featuring real-time crowd monitoring, AI-powered security surveillance, takeaway ordering, and intelligent recommendations.

## 🌟 Features

### For Users
- **Real-time Crowd Monitoring**: Check current crowd levels with live updates
- **Smart Recommendations**: Get personalized visit time suggestions based on crowd data
- **Location Services**: Find nearby branches with better crowd conditions
- **Takeaway Ordering**: Order food and beverages with easy checkout
- **AI Assistant**: Get instant help and information about mall services
- **Crowd Analytics**: View historical crowd patterns and trends

### For Administrators
- **Security Monitoring**: AI-powered theft detection with real-time alerts
- **Inventory Management**: Track products, stock levels, and expiry dates
- **Order Management**: Process and track customer orders
- **Analytics Dashboard**: Comprehensive performance metrics and reports
- **Admin Chatbot**: AI assistant for administrative tasks
- **Real-time Alerts**: Instant notifications for security incidents

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- Python 3.8+ (for AI components)
- OpenCV and YOLO models

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd mallhub
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Download YOLO models**
   ```bash
   # The yolov8n.pt and yolov8s.pt files should be in the root directory
   # These are used for crowd counting and theft detection
   ```

### Running the Application

1. **Start the web server**
   ```bash
   npm start
   # or for development
   npm run dev
   ```

2. **Start crowd monitoring (optional)**
   ```bash
   python mall_status.py
   ```

3. **Start theft detection (optional)**
   ```bash
   python thief_detection.py
   ```

4. **Access the application**
   - User Interface: http://localhost:3000
   - Admin Panel: http://localhost:3000/admin
   - API Health: http://localhost:3000/api/health

## 📁 Project Structure

```
mallhub/
├── public/                 # Frontend files
│   ├── index.html         # User interface
│   ├── admin.html         # Admin panel
│   ├── styles.css         # User styles
│   ├── admin-styles.css   # Admin styles
│   ├── script.js          # User JavaScript
│   └── admin.js           # Admin JavaScript
├── data/                  # Data storage
│   ├── crowd_data.json    # Crowd monitoring data
│   ├── alerts.json        # Security alerts
│   ├── products.json      # Product inventory
│   ├── orders.json        # Customer orders
│   └── users.json         # User data
├── mall_status.py         # Crowd monitoring system
├── thief_detection.py     # AI theft detection
├── server_simple.js       # Express.js server
├── requirements.txt       # Python dependencies
├── package.json           # Node.js dependencies
└── README.md             # This file
```

## 🔧 Configuration

### Environment Variables
Create a `.env` file in the root directory:

```env
PORT=3000
NODE_ENV=development
```

### Video Files
Place your video files in the root directory:
- `crowd_footage.mp4` - For crowd monitoring
- `entry_output.mp4` - Entry camera output
- `exit_output.mp4` - Exit camera output

## 📊 API Endpoints

### Crowd Monitoring
- `GET /api/crowd/current` - Get current crowd data
- `POST /api/crowd/update` - Update crowd data

### Security
- `GET /api/alerts` - Get security alerts
- `POST /api/alerts` - Create new alert
- `PUT /api/alerts/:id/resolve` - Resolve alert
- `PUT /api/alerts/:id/dismiss` - Dismiss alert

### Products
- `GET /api/products` - Get all products
- `POST /api/products` - Add new product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

### Orders
- `GET /api/orders` - Get all orders
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id` - Update order status

### Analytics
- `GET /api/analytics/crowd` - Crowd analytics
- `GET /api/analytics/orders` - Order analytics

### Location Services
- `GET /api/branches/nearby` - Get nearby branches

## 🤖 AI Components

### Crowd Monitoring (`mall_status.py`)
- Uses YOLO v8 for person detection
- DeepSort for object tracking
- Real-time crowd counting
- Automatic alert generation

### Theft Detection (`thief_detection.py`)
- Behavioral analysis
- Suspicious activity detection
- Real-time alert system
- Integration with admin panel

## 🎨 User Interface Features

### User Dashboard
- **Home Section**: Overview with live stats
- **Crowd Monitor**: Real-time crowd levels and recommendations
- **Takeaway**: Food ordering system
- **AI Assistant**: Chatbot for help and information

### Admin Panel
- **Dashboard**: Overview of all systems
- **Security**: Real-time monitoring and alerts
- **Inventory**: Product management
- **Orders**: Order processing
- **Analytics**: Performance metrics
- **AI Assistant**: Administrative help

## 🔒 Security Features

- Real-time video analysis
- Suspicious behavior detection
- Automatic alert generation
- Admin notification system
- Historical incident tracking

## 📱 Responsive Design

The application is fully responsive and works on:
- Desktop computers
- Tablets
- Mobile phones
- Touch devices

## 🚀 Deployment

### Local Development
```bash
npm run dev
```

### Production
```bash
npm start
```

### Docker (Optional)
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔧 Customization

### Adding New Products
1. Use the admin panel to add products
2. Or edit `data/products.json` directly
3. Include: name, category, price, stock, description, image

### Modifying Crowd Limits
Edit the alert limits in `mall_status.py`:
```python
ALERT_LIMIT = 50  # Adjust this value
```

### Customizing AI Detection
Modify detection parameters in `thief_detection.py`:
```python
SUSPICIOUS_BEHAVIOR_THRESHOLD = 30  # seconds
CONF_THRESHOLD = 0.5  # confidence threshold
```

## 📈 Analytics and Reporting

The system provides comprehensive analytics:
- Crowd patterns and trends
- Peak hours analysis
- Order performance metrics
- Security incident reports
- Revenue tracking

## 🔄 Real-time Updates

The application uses Socket.IO for real-time communication:
- Live crowd updates
- Instant security alerts
- Order status changes
- Admin notifications

## 🛠️ Troubleshooting

### Common Issues

1. **Port already in use**
   ```bash
   # Change port in server_simple.js or use different port
   PORT=3001 npm start
   ```

2. **Python dependencies not found**
   ```bash
   pip install -r requirements.txt
   ```

3. **YOLO models missing**
   - Download YOLO models from official repository
   - Place in root directory

4. **Video files not found**
   - Ensure video files are in root directory
   - Check file permissions

### Logs
Check console output for detailed error messages and system status.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- YOLO v8 for object detection
- DeepSort for object tracking
- OpenCV for computer vision
- Socket.IO for real-time communication
- Chart.js for data visualization

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the troubleshooting section

---

**MallHub** - Making mall management smarter with AI! 🏬✨ 