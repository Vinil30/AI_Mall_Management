#!/usr/bin/env python3
"""
Test script to verify Python dependencies and detection processes
"""

import sys
import os
import cv2
import numpy as np
import requests
import json
import time

def test_imports():
    """Test if all required modules can be imported"""
    print("🔍 Testing Python imports...")
    
    try:
        from ultralytics import YOLO
        print("✅ ultralytics imported successfully")
    except ImportError as e:
        print(f"❌ Failed to import ultralytics: {e}")
        return False
    
    try:
        from deep_sort_realtime.deepsort_tracker import DeepSort
        print("✅ deep_sort_realtime imported successfully")
    except ImportError as e:
        print(f"❌ Failed to import deep_sort_realtime: {e}")
        return False
    
    try:
        import cv2
        print(f"✅ OpenCV imported successfully (version {cv2.__version__})")
    except ImportError as e:
        print(f"❌ Failed to import OpenCV: {e}")
        return False
    
    try:
        import numpy as np
        print(f"✅ NumPy imported successfully (version {np.__version__})")
    except ImportError as e:
        print(f"❌ Failed to import NumPy: {e}")
        return False
    
    return True

def test_files():
    """Test if required files exist"""
    print("\n📁 Testing required files...")
    
    required_files = [
        "crowd_footage.mp4",
        "yolov8n.pt",
        "mall_status.py",
        "thief_detection.py"
    ]
    
    missing_files = []
    for file in required_files:
        if os.path.exists(file):
            size = os.path.getsize(file) / (1024 * 1024)  # MB
            print(f"✅ {file} exists ({size:.1f} MB)")
        else:
            print(f"❌ {file} missing")
            missing_files.append(file)
    
    return len(missing_files) == 0

def test_video():
    """Test if video file can be opened"""
    print("\n🎥 Testing video file...")
    
    try:
        cap = cv2.VideoCapture("crowd_footage.mp4")
        if not cap.isOpened():
            print("❌ Could not open video file")
            return False
        
        # Get video properties
        fps = cap.get(cv2.CAP_PROP_FPS)
        frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        
        print(f"✅ Video opened successfully:")
        print(f"   - FPS: {fps}")
        print(f"   - Frames: {frame_count}")
        print(f"   - Resolution: {width}x{height}")
        
        # Try to read first frame
        ret, frame = cap.read()
        if ret:
            print("✅ First frame read successfully")
        else:
            print("❌ Could not read first frame")
            return False
        
        cap.release()
        return True
        
    except Exception as e:
        print(f"❌ Error testing video: {e}")
        return False

def test_yolo():
    """Test if YOLO model can be loaded"""
    print("\n🤖 Testing YOLO model...")
    
    try:
        from ultralytics import YOLO
        model = YOLO("yolov8n.pt")
        print("✅ YOLO model loaded successfully")
        
        # Test inference on a small dummy image
        dummy_image = np.zeros((640, 640, 3), dtype=np.uint8)
        results = model(dummy_image, conf=0.5)
        print("✅ YOLO inference test passed")
        
        return True
        
    except Exception as e:
        print(f"❌ Error testing YOLO: {e}")
        return False

def test_deepsort():
    """Test if DeepSort can be initialized"""
    print("\n🎯 Testing DeepSort...")
    
    try:
        from deep_sort_realtime.deepsort_tracker import DeepSort
        tracker = DeepSort(max_age=30, embedder='mobilenet', half=False)
        print("✅ DeepSort initialized successfully")
        return True
        
    except Exception as e:
        print(f"❌ Error testing DeepSort: {e}")
        return False

def test_backend():
    """Test if backend server is accessible"""
    print("\n🌐 Testing backend connection...")
    
    try:
        response = requests.get("http://localhost:3000/api/health", timeout=5)
        if response.status_code == 200:
            print("✅ Backend server is accessible")
            return True
        else:
            print(f"⚠️  Backend responded with status {response.status_code}")
            return False
    except Exception as e:
        print(f"⚠️  Backend not accessible: {e}")
        print("   This is okay if the Node.js server isn't running yet")
        return False

def test_modules():
    """Test if Python modules can be executed"""
    print("\n📜 Testing Python modules...")
    
    # Test mall_status.py
    try:
        result = os.system("python -c \"import mall_status; print('✅ mall_status.py imports successfully')\"")
        if result == 0:
            print("✅ mall_status.py module test passed")
        else:
            print("❌ mall_status.py module test failed")
            return False
    except Exception as e:
        print(f"❌ Error testing mall_status.py: {e}")
        return False
    
    # Test thief_detection.py
    try:
        result = os.system("python -c \"import thief_detection; print('✅ thief_detection.py imports successfully')\"")
        if result == 0:
            print("✅ thief_detection.py module test passed")
        else:
            print("❌ thief_detection.py module test failed")
            return False
    except Exception as e:
        print(f"❌ Error testing thief_detection.py: {e}")
        return False
    
    return True

def main():
    """Run all tests"""
    print("🧪 MallHub Python Environment Test")
    print("=" * 40)
    
    tests = [
        ("Python Imports", test_imports),
        ("Required Files", test_files),
        ("Video File", test_video),
        ("YOLO Model", test_yolo),
        ("DeepSort", test_deepsort),
        ("Backend Connection", test_backend),
        ("Python Modules", test_modules)
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        try:
            if test_func():
                passed += 1
            else:
                print(f"❌ {test_name} test failed")
        except Exception as e:
            print(f"❌ {test_name} test error: {e}")
    
    print("\n" + "=" * 40)
    print(f"📊 Test Results: {passed}/{total} tests passed")
    
    if passed == total:
        print("🎉 All tests passed! Your Python environment is ready.")
        print("\n🚀 You can now run:")
        print("   - python run_detection.py (to start all detection processes)")
        print("   - python mall_status.py (to start crowd monitoring)")
        print("   - python thief_detection.py (to start security detection)")
    else:
        print("⚠️  Some tests failed. Please check the errors above.")
        print("\n💡 Common solutions:")
        print("   - Install missing dependencies: pip install -r requirements.txt")
        print("   - Ensure all required files are in the current directory")
        print("   - Start the Node.js server: node server_simple.js")
    
    return passed == total

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1) 