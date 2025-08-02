#!/usr/bin/env python3
"""
Main detection coordinator for MallHub Security System
Runs all detection processes and manages real-time updates
"""

import subprocess
import threading
import time
import json
import os
import signal
import sys
from datetime import datetime
import requests

class DetectionCoordinator:
    def __init__(self):
        self.processes = {}
        self.running = False
        self.backend_url = "http://localhost:3000"
        
    def start_process(self, name, command, args=None):
        """Start a Python process"""
        try:
            if args:
                full_command = [command] + args
            else:
                full_command = [command]
                
            print(f"🚀 Starting {name}...")
            process = subprocess.Popen(
                full_command,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
                bufsize=1,
                universal_newlines=True
            )
            
            self.processes[name] = process
            print(f"✅ {name} started with PID: {process.pid}")
            return process
            
        except Exception as e:
            print(f"❌ Failed to start {name}: {e}")
            return None
    
    def monitor_process(self, name, process):
        """Monitor a process and restart if it fails"""
        while self.running and process.poll() is None:
            time.sleep(1)
        
        if self.running and process.poll() is not None:
            print(f"⚠️  {name} process stopped, restarting...")
            # Restart the process
            if name == "mall_status":
                self.start_process(name, "python", ["mall_status.py"])
            elif name == "thief_detection":
                self.start_process(name, "python", ["thief_detection.py"])
    
    def start_all_detections(self):
        """Start all detection processes"""
        self.running = True
        
        # Start mall status monitoring
        mall_process = self.start_process("mall_status", "python", ["mall_status.py"])
        if mall_process:
            threading.Thread(target=self.monitor_process, args=("mall_status", mall_process), daemon=True).start()
        
        # Start thief detection
        thief_process = self.start_process("thief_detection", "python", ["thief_detection.py"])
        if thief_process:
            threading.Thread(target=self.monitor_process, args=("thief_detection", thief_process), daemon=True).start()
        
        # Start status updater
        threading.Thread(target=self.status_updater, daemon=True).start()
        
        print("🎯 All detection processes started!")
        print("📊 Real-time updates will be sent to the web interface")
        print("Press Ctrl+C to stop all processes")
    
    def status_updater(self):
        """Continuously update status and send to backend"""
        while self.running:
            try:
                # Read status.json if it exists
                if os.path.exists("status.json"):
                    with open("status.json", "r") as f:
                        status_data = json.load(f)
                    
                    # Send to backend API
                    self.send_status_update(status_data)
                
                # Check if processes are still running
                for name, process in self.processes.items():
                    if process.poll() is not None:
                        print(f"⚠️  {name} process has stopped")
                
                time.sleep(2)  # Update every 2 seconds
                
            except Exception as e:
                print(f"❌ Error in status updater: {e}")
                time.sleep(5)
    
    def send_status_update(self, status_data):
        """Send status update to backend"""
        try:
            response = requests.post(
                f"{self.backend_url}/api/crowd/update",
                json=status_data,
                timeout=5
            )
            if response.status_code == 200:
                print(f"📡 Status sent: {status_data.get('total_inside', 0)} people inside")
        except Exception as e:
            print(f"❌ Failed to send status update: {e}")
    
    def stop_all_processes(self):
        """Stop all running processes"""
        self.running = False
        print("\n🛑 Stopping all detection processes...")
        
        for name, process in self.processes.items():
            try:
                print(f"🛑 Stopping {name}...")
                process.terminate()
                process.wait(timeout=5)
                print(f"✅ {name} stopped")
            except subprocess.TimeoutExpired:
                print(f"⚠️  Force killing {name}...")
                process.kill()
            except Exception as e:
                print(f"❌ Error stopping {name}: {e}")
        
        print("✅ All processes stopped")

def signal_handler(signum, frame):
    """Handle Ctrl+C gracefully"""
    print("\n🛑 Received interrupt signal")
    if coordinator:
        coordinator.stop_all_processes()
    sys.exit(0)

def check_dependencies():
    """Check if all required files exist"""
    required_files = [
        "mall_status.py",
        "thief_detection.py", 
        "crowd_footage.mp4",
        "yolov8n.pt"
    ]
    
    missing_files = []
    for file in required_files:
        if not os.path.exists(file):
            missing_files.append(file)
    
    if missing_files:
        print("❌ Missing required files:")
        for file in missing_files:
            print(f"   - {file}")
        return False
    
    print("✅ All required files found")
    return True

def check_backend():
    """Check if backend server is running"""
    try:
        response = requests.get("http://localhost:3000/api/health", timeout=5)
        if response.status_code == 200:
            print("✅ Backend server is running")
            return True
        else:
            print("⚠️  Backend server responded but not healthy")
            return False
    except Exception as e:
        print(f"⚠️  Backend server not accessible: {e}")
        print("   Please start the Node.js server first: node server_simple.js")
        return False

if __name__ == "__main__":
    print("🔒 MallHub Security System - Detection Coordinator")
    print("=" * 50)
    
    # Set up signal handler for graceful shutdown
    signal.signal(signal.SIGINT, signal_handler)
    
    # Check dependencies
    if not check_dependencies():
        sys.exit(1)
    
    # Check backend
    if not check_backend():
        print("💡 You can still run the detection processes, but web updates may not work")
    
    # Create and start coordinator
    coordinator = DetectionCoordinator()
    
    try:
        coordinator.start_all_detections()
        
        # Keep main thread alive
        while coordinator.running:
            time.sleep(1)
            
    except KeyboardInterrupt:
        print("\n🛑 Interrupted by user")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")
    finally:
        coordinator.stop_all_processes()
        print("👋 Detection coordinator stopped") 