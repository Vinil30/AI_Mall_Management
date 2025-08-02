import cv2
import numpy as np
import pandas as pd
import json
import requests
import time
from ultralytics import YOLO
from deep_sort_realtime.deepsort_tracker import DeepSort

# ---------------- CONFIG ----------------
ENTRY_VIDEO_PATH = "entry_footage1.mp4"
EXIT_VIDEO_PATH  = "exit_footage1.mp4"
YOLO_WEIGHTS     = "yolov8n.pt"
CSV_LOG_PATH     = "mall_log.csv"
OUTPUT_ENTRY_VIDEO = "entry_output.mp4"
OUTPUT_EXIT_VIDEO = "exit_output.mp4"
STATUS_JSON_PATH = "status.json"
BACKEND_URL      = "http://localhost:3000"
SKIP_N           = 2            # process every Nth frame
CONF_THRES       = 0.5
ALERT_LIMIT      = 10           # crowd‑limit for alert
MAX_FRAMES       = 1000         # maximum frames to process (prevent infinite loops)

# --------------- SETUP ------------------
model = YOLO(YOLO_WEIGHTS)
# Use simpler embedder to avoid crashes
entry_tracker = DeepSort(max_age=30, embedder='mobilenet', half=False)
exit_tracker  = DeepSort(max_age=30, embedder='mobilenet', half=False)

entry_cap = cv2.VideoCapture(ENTRY_VIDEO_PATH)
exit_cap  = cv2.VideoCapture(EXIT_VIDEO_PATH)

# Get video properties for output
entry_width = int(entry_cap.get(cv2.CAP_PROP_FRAME_WIDTH))
entry_height = int(entry_cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
exit_width = int(exit_cap.get(cv2.CAP_PROP_FRAME_WIDTH))
exit_height = int(exit_cap.get(cv2.CAP_PROP_FRAME_HEIGHT))

fps = max(entry_cap.get(cv2.CAP_PROP_FPS) or 30,
          exit_cap.get(cv2.CAP_PROP_FPS) or 30)
delay_ms = int(1000 / fps)

# Initialize video writers
try:
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
except:
    fourcc = cv2.VideoWriter_fourcc(*'XVID')  # fallback codec
    
entry_writer = cv2.VideoWriter(OUTPUT_ENTRY_VIDEO, fourcc, fps, (entry_width, entry_height))
exit_writer = cv2.VideoWriter(OUTPUT_EXIT_VIDEO, fourcc, fps, (exit_width, exit_height))

entry_ids, exit_ids = set(), set()
frame_idx = 0
alert_triggered = False         # avoids spamming alerts

# --- Logging for debugging ---
def log(msg):
    print(f"[mall_status.py] {msg}")

def send_status_to_backend(status_data):
    """Send status data to backend API"""
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/crowd/update",
            json=status_data,
            timeout=5
        )
        if response.status_code == 200:
            print(f"📡 Status sent to backend: {status_data['total_inside']} people inside")
        else:
            print(f"⚠️  Backend responded with status {response.status_code}")
    except Exception as e:
        print(f"❌ Failed to send status to backend: {e}")

print("[INFO] Dual‑camera people counter started (press Q to quit)")

# ================= MAIN LOOP =================
while frame_idx < MAX_FRAMES:
    frame_idx += 1
    entry_ret, entry_frame = entry_cap.read()
    exit_ret,  exit_frame  = exit_cap.read()

    # --- Check for frame read errors ---
    if not entry_ret or entry_frame is None:
        log(f"ERROR: Failed to read entry frame at index {frame_idx}")
        break
    if not exit_ret or exit_frame is None:
        log(f"ERROR: Failed to read exit frame at index {frame_idx}")
        break

    # -------- ENTRY CAMERA ---------
    if entry_ret and frame_idx % SKIP_N == 0:
        try:
            results = model(entry_frame, conf=CONF_THRES)[0]
            detections = []
            for *xyxy, score, cls in results.boxes.data.cpu().tolist():
                if int(cls) == 0 and score > CONF_THRES:
                    x1, y1, x2, y2 = map(int, xyxy)
                    w, h = x2 - x1, y2 - y1
                    detections.append(([x1, y1, w, h], score, 'person'))
                    cv2.rectangle(entry_frame, (x1, y1), (x2, y2), (0, 255, 0), 2)

            try:
                tracks = entry_tracker.update_tracks(detections, frame=entry_frame)
                for track in tracks:
                    if not track.is_confirmed(): continue
                    entry_ids.add(track.track_id)
                    x, y, w, h = track.to_tlwh()
                    cx, cy = int(x + w / 2), int(y + h / 2)
                    cv2.putText(entry_frame, f'IN {track.track_id}', (cx, cy),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 255, 0), 2)
            except Exception as track_error:
                print(f"Tracking error in entry camera: {track_error}")
                continue
        except Exception as e:
            print(f"Error in entry camera processing: {e}")
            continue

        cv2.rectangle(entry_frame, (10, 20), (300, 60), (0, 255, 0), -1)
        cv2.putText(entry_frame, f"👤 IN COUNT: {len(entry_ids)}", (15, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.9, (0, 0, 0), 3, lineType=cv2.LINE_AA)
        # cv2.imshow("Entry Camera", entry_frame)
        entry_writer.write(entry_frame)
        log(f"Wrote entry frame {frame_idx}")
        cv2.imwrite('live_entry.jpg', entry_frame)

    # -------- EXIT CAMERA ----------
    if exit_ret and frame_idx % SKIP_N == 0:
        try:
            results = model(exit_frame, conf=CONF_THRES)[0]
            detections = []
            for *xyxy, score, cls in results.boxes.data.cpu().tolist():
                if int(cls) == 0 and score > CONF_THRES:
                    x1, y1, x2, y2 = map(int, xyxy)
                    w, h = x2 - x1, y2 - y1
                    detections.append(([x1, y1, w, h], score, 'person'))
                    cv2.rectangle(exit_frame, (x1, y1), (x2, y2), (0, 0, 255), 2)

            try:
                tracks = exit_tracker.update_tracks(detections, frame=exit_frame)
                for track in tracks:
                    if not track.is_confirmed(): continue
                    exit_ids.add(track.track_id)
                    x, y, w, h = track.to_tlwh()
                    cx, cy = int(x + w / 2), int(y + h / 2)
                    cv2.putText(exit_frame, f'OUT {track.track_id}', (cx, cy),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 0, 255), 2)
            except Exception as track_error:
                print(f"Tracking error in exit camera: {track_error}")
                continue
        except Exception as e:
            print(f"Error in exit camera processing: {e}")
            continue

        cv2.rectangle(exit_frame, (10, 20), (300, 60), (0, 0, 255), -1)
        cv2.putText(exit_frame, f"🚪 OUT COUNT: {len(exit_ids)}", (15, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.9, (255, 255, 255), 3, lineType=cv2.LINE_AA)
        # cv2.imshow("Exit Camera", exit_frame)
        exit_writer.write(exit_frame)
        log(f"Wrote exit frame {frame_idx}")
        cv2.imwrite('live_exit.jpg', exit_frame)

    # ----- LIVE TERMINAL READ‑OUT + ALERT -----
    if frame_idx % SKIP_N == 0:
        total_inside = len(entry_ids - exit_ids)
        progress = (frame_idx / MAX_FRAMES) * 100
        print(f"\rFrame {frame_idx}/{MAX_FRAMES} ({progress:.1f}%) | "
              f"IN: {len(entry_ids):4d} | OUT: {len(exit_ids):4d} "
              f"| TOTAL INSIDE: {total_inside:4d}", end="", flush=True)

        # Save current status to JSON for website access
        status_data = {
            "entry_count": len(entry_ids),
            "exit_count": len(exit_ids),
            "total_inside": total_inside,
            "alert_triggered": total_inside > ALERT_LIMIT,
            "timestamp": pd.Timestamp.now().isoformat(),
            "alert_limit": ALERT_LIMIT
        }
        
        with open(STATUS_JSON_PATH, 'w') as f:
            json.dump(status_data, f, indent=2)
        
        # Send to backend API
        send_status_to_backend(status_data)

        if total_inside > ALERT_LIMIT and not alert_triggered:
            print(f"\n⚠️  ALERT: Total crowd inside exceeds limit! ({total_inside})",
                  flush=True)
            alert_triggered = True
        elif total_inside <= ALERT_LIMIT and alert_triggered:
            # reset flag when crowd goes back below limit
            alert_triggered = False

    # ---------- QUIT CONDITIONS ----------
    # key = cv2.waitKey(delay_ms) & 0xFF
    if not entry_ret and not exit_ret:
        break

# ================ WRAP‑UP ====================
entry_cap.release()
exit_cap.release()
entry_writer.release()
exit_writer.release()
cv2.destroyAllWindows()

unique_visitors = len(entry_ids - exit_ids)
pd.DataFrame([{
    "Entry_Count":     len(entry_ids),
    "Exit_Count":      len(exit_ids),
    "Unique_Visitors": unique_visitors
}]).to_csv(CSV_LOG_PATH, index=False)

print("\n\n========== FINAL COUNTS ==========")
print(f"Entries : {len(entry_ids)}")
print(f"Exits   : {len(exit_ids)}")
print(f"Unique Visitors (still inside) : {unique_visitors}")
print(f"Log saved → {CSV_LOG_PATH}")
print(f"Entry video saved → {OUTPUT_ENTRY_VIDEO}")
print(f"Exit video saved → {OUTPUT_EXIT_VIDEO}")
print(f"Status JSON saved → {STATUS_JSON_PATH}")
