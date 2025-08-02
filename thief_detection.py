import cv2
import numpy as np
import requests
import json
import time
from ultralytics import YOLO
from deep_sort_realtime.deepsort_tracker import DeepSort

# Configuration
VIDEO_PATH = "crowd_footage.mp4"  # Use the same video file
YOLO_WEIGHTS = "yolov8n.pt"
BACKEND_URL = "http://localhost:3000"
ALERT_ENDPOINT = f"{BACKEND_URL}/api/alerts"
CROWD_ENDPOINT = f"{BACKEND_URL}/api/crowd/update"

# Detection parameters
CONF_THRESHOLD = 0.5
SUSPICIOUS_BEHAVIOR_THRESHOLD = 30  # seconds of suspicious activity
TRACKING_HISTORY_LENGTH = 100

class ThiefDetector:
    def __init__(self):
        self.model = YOLO(YOLO_WEIGHTS)
        self.tracker = DeepSort(max_age=30, embedder='mobilenet', half=False)
        self.tracking_history = {}  # track_id -> [(x, y, timestamp), ...]
        self.suspicious_tracks = set()
        self.alert_cooldown = {}  # track_id -> last_alert_time
        
    def log(self, msg):
        print(f"[thief_detection.py] {msg}")

    def detect_suspicious_behavior(self, track_id, current_pos, timestamp):
        """Detect suspicious behavior based on movement patterns"""
        if track_id not in self.tracking_history:
            self.tracking_history[track_id] = []
            
        history = self.tracking_history[track_id]
        history.append((current_pos, timestamp))
        
        # Keep only recent history
        if len(history) > TRACKING_HISTORY_LENGTH:
            history.pop(0)
            
        # Analyze movement patterns
        if len(history) >= 10:
            # Check for erratic movement (sudden direction changes)
            recent_positions = history[-10:]
            directions = []
            
            for i in range(1, len(recent_positions)):
                prev_pos, _ = recent_positions[i-1]
                curr_pos, _ = recent_positions[i]
                
                dx = curr_pos[0] - prev_pos[0]
                dy = curr_pos[1] - prev_pos[1]
                
                if dx != 0 or dy != 0:
                    direction = np.arctan2(dy, dx)
                    directions.append(direction)
            
            # Check for rapid direction changes
            if len(directions) >= 5:
                direction_changes = 0
                for i in range(1, len(directions)):
                    angle_diff = abs(directions[i] - directions[i-1])
                    if angle_diff > np.pi/2:  # 90 degree change
                        direction_changes += 1
                
                # If too many direction changes, mark as suspicious
                if direction_changes >= 3:
                    return True
                    
        return False
    
    def send_alert(self, track_id, alert_type, message, confidence=0.8):
        """Send alert to backend API"""
        current_time = time.time()
        
        # Check cooldown to avoid spam
        if track_id in self.alert_cooldown:
            if current_time - self.alert_cooldown[track_id] < 60:  # 1 minute cooldown
                return
                
        alert_data = {
            "type": alert_type,
            "message": message,
            "severity": "high" if confidence > 0.8 else "medium",
            "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
            "track_id": str(track_id),
            "confidence": confidence
        }
        
        try:
            response = requests.post(ALERT_ENDPOINT, json=alert_data)
            if response.status_code in [200, 201]:  # Both 200 OK and 201 Created are success
                print(f"✅ Alert sent: {message}")
                self.alert_cooldown[track_id] = current_time
            else:
                print(f"❌ Failed to send alert: {response.status_code}")
        except Exception as e:
            print(f"❌ Error sending alert: {e}")
    
    def send_crowd_update(self, crowd_data):
        """Send crowd data update to backend"""
        try:
            response = requests.post(CROWD_ENDPOINT, json=crowd_data)
            if response.status_code != 200:
                print(f"❌ Failed to send crowd update: {response.status_code}")
        except Exception as e:
            print(f"❌ Error sending crowd update: {e}")
    
    def process_frame(self, frame, frame_count):
        """Process a single frame for thief detection"""
        try:
            # Run YOLO detection
            results = self.model(frame, conf=CONF_THRESHOLD)[0]
            detections = []
            
            for *xyxy, score, cls in results.boxes.data.cpu().tolist():
                if int(cls) == 0 and score > CONF_THRESHOLD:  # Person class
                    x1, y1, x2, y2 = map(int, xyxy)
                    w, h = x2 - x1, y2 - y1
                    detections.append(([x1, y1, w, h], score, 'person'))
            
            # Update tracking
            tracks = self.tracker.update_tracks(detections, frame=frame)
            
            current_time = time.time()
            active_tracks = 0
            
            for track in tracks:
                if not track.is_confirmed():
                    continue
                    
                track_id = track.track_id
                active_tracks += 1
                
                # Get current position
                x, y, w, h = track.to_tlwh()
                current_pos = (int(x + w/2), int(y + h/2))
                
                # Draw tracking box
                color = (0, 255, 0)  # Green for normal
                if track_id in self.suspicious_tracks:
                    color = (0, 0, 255)  # Red for suspicious
                
                cv2.rectangle(frame, (int(x), int(y)), (int(x + w), int(y + h)), color, 2)
                cv2.putText(frame, f'ID: {track_id}', (int(x), int(y) - 10),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 2)
                
                # Detect suspicious behavior
                if self.detect_suspicious_behavior(track_id, current_pos, current_time):
                    if track_id not in self.suspicious_tracks:
                        self.suspicious_tracks.add(track_id)
                        self.send_alert(
                            track_id,
                            "Suspicious Behavior",
                            f"Person {track_id} showing erratic movement patterns",
                            0.85
                        )
                
                # Check for loitering (staying in same area too long)
                if track_id in self.tracking_history:
                    history = self.tracking_history[track_id]
                    if len(history) > 50:  # At least 50 frames of tracking
                        recent_positions = history[-20:]  # Last 20 positions
                        positions = [pos for pos, _ in recent_positions]
                        
                        # Calculate area covered
                        x_coords = [pos[0] for pos in positions]
                        y_coords = [pos[1] for pos in positions]
                        
                        area_covered = (max(x_coords) - min(x_coords)) * (max(y_coords) - min(y_coords))
                        
                        # If person is staying in a small area, might be loitering
                        if area_covered < 1000:  # Small area threshold
                            self.send_alert(
                                track_id,
                                "Loitering",
                                f"Person {track_id} loitering in restricted area",
                                0.75
                            )
            
            # Send crowd update every 30 frames (about 1 second at 30fps)
            if frame_count % 30 == 0:
                crowd_data = {
                    "total_inside": active_tracks,
                    "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
                    "alert_triggered": len(self.suspicious_tracks) > 0
                }
                self.send_crowd_update(crowd_data)
            
            return frame
            
        except Exception as e:
            print(f"❌ Error processing frame: {e}")
            return frame
    
    def run_detection(self):
        """Main detection loop"""
        cap = cv2.VideoCapture(VIDEO_PATH)
        
        if not cap.isOpened():
            self.log(f"ERROR: Could not open video file {VIDEO_PATH}")
            return
        
        print("🚀 Starting thief detection system...")
        print(f"📡 Backend URL: {BACKEND_URL}")
        print("Press 'q' to quit")
        
        frame_count = 0
        # --- Add VideoWriter for processed output ---
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        out = cv2.VideoWriter('thief_output.mp4', fourcc, fps, (width, height))
        
        while True:
            ret, frame = cap.read()
            if not ret or frame is None:
                self.log(f"ERROR: Failed to read frame at index {frame_count}")
                break
            
            frame_count += 1
            
            # Process frame
            processed_frame = self.process_frame(frame, frame_count)
            
            # Add status overlay
            cv2.rectangle(processed_frame, (10, 10), (400, 80), (0, 0, 0), -1)
            cv2.putText(processed_frame, f"Frame: {frame_count}", (20, 30),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2)
            cv2.putText(processed_frame, f"Suspicious: {len(self.suspicious_tracks)}", (20, 55),
                       cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
            
            # --- Write processed frame to output video ---
            out.write(processed_frame)
            self.log(f"Wrote frame {frame_count}")
            cv2.imwrite('live_thief.jpg', processed_frame)
            
            # Display frame
            # cv2.imshow("Thief Detection", processed_frame)
            
            # Check for quit
            # if cv2.waitKey(1) & 0xFF == ord('q'):
            #     break
        
        cap.release()
        out.release()
        cv2.destroyAllWindows()
        print("✅ Detection system stopped")

def main():
    """Main function"""
    print("🔒 Mall Security - Thief Detection System")
    print("=" * 50)
    
    # Check if backend is running
    try:
        response = requests.get(f"{BACKEND_URL}/api/health", timeout=5)
        if response.status_code == 200:
            print("✅ Backend connection successful")
        else:
            print("⚠️  Backend responded but not healthy")
    except Exception as e:
        print(f"⚠️  Warning: Could not connect to backend: {e}")
        print("   Detection will continue but alerts may not be sent")
    
    # Initialize and run detector
    detector = ThiefDetector()
    detector.run_detection()

if __name__ == "__main__":
    main() 