#!/usr/bin/env python3
"""
Status checker for MallHub Security System
Verifies that all components are running and communicating properly
"""

import requests
import json
import os
import time
from datetime import datetime

def check_backend():
    """Check if backend server is running"""
    try:
        response = requests.get("http://localhost:3000/api/health", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Backend Server: Running")
            print(f"   Status: {data.get('status', 'unknown')}")
            print(f"   Timestamp: {data.get('timestamp', 'unknown')}")
            return True
        else:
            print(f"❌ Backend Server: Responded with status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Backend Server: Not accessible ({e})")
        return False

def check_status_file():
    """Check if status.json is being updated"""
    try:
        if os.path.exists("status.json"):
            with open("status.json", "r") as f:
                data = json.load(f)
            
            # Check if data is recent (within last 30 seconds)
            timestamp = data.get("timestamp", "")
            if timestamp:
                try:
                    # Parse timestamp
                    dt = datetime.fromisoformat(timestamp.replace('Z', '+00:00'))
                    age = (datetime.now(dt.tzinfo) - dt).total_seconds()
                    
                    if age < 30:
                        print(f"✅ Status File: Updated {age:.1f} seconds ago")
                        print(f"   Entry Count: {data.get('entry_count', 0)}")
                        print(f"   Exit Count: {data.get('exit_count', 0)}")
                        print(f"   Total Inside: {data.get('total_inside', 0)}")
                        print(f"   Alert Triggered: {data.get('alert_triggered', False)}")
                        return True
                    else:
                        print(f"⚠️  Status File: Last updated {age:.1f} seconds ago (may be stale)")
                        return False
                except Exception as e:
                    print(f"⚠️  Status File: Could not parse timestamp ({e})")
                    return False
            else:
                print("❌ Status File: No timestamp found")
                return False
        else:
            print("❌ Status File: status.json not found")
            return False
    except Exception as e:
        print(f"❌ Status File: Error reading file ({e})")
        return False

def check_video_files():
    """Check if video output files exist"""
    video_files = [
        ("entry_output.mp4", "Entry Analysis Video"),
        ("exit_output.mp4", "Exit Analysis Video")
    ]
    
    all_exist = True
    for filename, description in video_files:
        if os.path.exists(filename):
            size = os.path.getsize(filename) / (1024 * 1024)  # MB
            print(f"✅ {description}: {filename} ({size:.1f} MB)")
        else:
            print(f"❌ {description}: {filename} not found")
            all_exist = False
    
    return all_exist

def check_web_interface():
    """Check if web interface is accessible"""
    try:
        response = requests.get("http://localhost:3000/admin.html", timeout=5)
        if response.status_code == 200:
            print("✅ Admin Panel: Accessible at http://localhost:3000/admin.html")
            return True
        else:
            print(f"❌ Admin Panel: Responded with status {response.status_code}")
            return False
    except Exception as e:
        print(f"❌ Admin Panel: Not accessible ({e})")
        return False

def check_api_endpoints():
    """Check if API endpoints are working"""
    endpoints = [
        ("/api/crowd/current", "Crowd Data API"),
        ("/api/alerts", "Alerts API"),
        ("/api/products", "Products API")
    ]
    
    working_endpoints = 0
    for endpoint, description in endpoints:
        try:
            response = requests.get(f"http://localhost:3000{endpoint}", timeout=5)
            if response.status_code == 200:
                print(f"✅ {description}: Working")
                working_endpoints += 1
            else:
                print(f"⚠️  {description}: Status {response.status_code}")
        except Exception as e:
            print(f"❌ {description}: Error ({e})")
    
    return working_endpoints >= 2  # At least 2 endpoints should work

def main():
    """Run all status checks"""
    print("🔍 MallHub Security System - Status Check")
    print("=" * 50)
    print(f"Time: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print()
    
    checks = [
        ("Backend Server", check_backend),
        ("Status File", check_status_file),
        ("Video Files", check_video_files),
        ("Web Interface", check_web_interface),
        ("API Endpoints", check_api_endpoints)
    ]
    
    passed = 0
    total = len(checks)
    
    for check_name, check_func in checks:
        print(f"\n📋 {check_name}:")
        try:
            if check_func():
                passed += 1
        except Exception as e:
            print(f"❌ {check_name} check failed: {e}")
    
    print("\n" + "=" * 50)
    print(f"📊 Overall Status: {passed}/{total} checks passed")
    
    if passed == total:
        print("🎉 All systems operational!")
        print("\n🌐 Access your system at:")
        print("   - Admin Panel: http://localhost:3000/admin.html")
        print("   - User Panel: http://localhost:3000/index.html")
        print("\n📡 Real-time data is being collected and displayed")
    elif passed >= total - 1:
        print("⚠️  Most systems operational, minor issues detected")
        print("   Check the warnings above for details")
    else:
        print("❌ Multiple systems have issues")
        print("   Please check the errors above and restart the system")
    
    print("\n💡 To restart the system:")
    print("   1. Stop current processes (Ctrl+C)")
    print("   2. Run: start_system.bat")
    print("   3. Or manually: node server_simple.js & python run_detection.py")

if __name__ == "__main__":
    main() 