import cv2
import os
from flask import Flask, Response, send_file

app = Flask(__name__)

# Paths to the latest JPEG frames (these will be updated by your analysis scripts)
ENTRY_JPEG = 'live_entry.jpg'
EXIT_JPEG = 'live_exit.jpg'
THIEF_JPEG = 'live_thief.jpg'

def generate_mjpeg(jpeg_path):
    while True:
        if os.path.exists(jpeg_path):
            frame = cv2.imread(jpeg_path)
            if frame is not None:
                ret, jpeg = cv2.imencode('.jpg', frame)
                if ret:
                    yield (b'--frame\r\n'
                           b'Content-Type: image/jpeg\r\n\r\n' + jpeg.tobytes() + b'\r\n')
        # Small sleep to avoid 100% CPU
        cv2.waitKey(30)

@app.route('/mjpeg/entry')
def mjpeg_entry():
    return Response(generate_mjpeg(ENTRY_JPEG), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/mjpeg/exit')
def mjpeg_exit():
    return Response(generate_mjpeg(EXIT_JPEG), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/mjpeg/thief')
def mjpeg_thief():
    return Response(generate_mjpeg(THIEF_JPEG), mimetype='multipart/x-mixed-replace; boundary=frame')

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=False, threaded=True) 