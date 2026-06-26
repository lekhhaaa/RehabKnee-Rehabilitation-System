import contextlib
from datetime import datetime
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

# Import routers
from routes import auth, patients, exercises, biomechanics, analytics

# Import Supabase connection functions
from database.supabase import init_db, close_db


# ---------------------------
# Application Lifespan
# ---------------------------
@contextlib.asynccontextmanager
async def lifespan(app: FastAPI):
    print("🚀 Starting Knee Rehab Platform API...")
    
    # Connect to Supabase
    init_db()

    yield

    # Clean up Supabase
    close_db()
    print("🛑 API shutdown complete.")


# ---------------------------
# Create FastAPI App
# ---------------------------
app = FastAPI(
    title="Knee Rehab Platform API",
    description="Backend API for Smart Knee Rehabilitation System",
    version="1.0",
    lifespan=lifespan
)


# ---------------------------
# Enable CORS (Frontend Access)
# ---------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3001",
        "http://localhost:8000",
        "http://127.0.0.1:8000",
        "http://localhost:8001",
        "http://127.0.0.1:8001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Error Handler to catch 500s and prevent them from masking as CORS errors
from fastapi.responses import JSONResponse
import traceback

@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    err_msg = f"🔥 CRITICAL SERVER ERROR: {str(exc)}\n{traceback.format_exc()}"
    print(err_msg) # Direct console output for visibility
    
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal Server Error", "error": str(exc), "traceback": traceback.format_exc()},
        headers={
            "Access-Control-Allow-Origin": "http://localhost:3000",
            "Access-Control-Allow-Credentials": "true"
        }
    )

@app.middleware("http")
async def log_requests(request, call_next):
    print(f"Incoming: {request.method} {request.url.path}")
    response = await call_next(request)
    return response


# ---------------------------
# API Routers
# ---------------------------
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(patients.router, prefix="/api/patients", tags=["Patients"])
app.include_router(exercises.router, prefix="/api/exercises", tags=["Exercises"])
app.include_router(biomechanics.router, prefix="/api/biomechanics", tags=["Biomechanics"])
app.include_router(analytics.router, prefix="/api/analytics", tags=["Analytics"])


# ---------------------------
# Root Endpoint
# ---------------------------
@app.get("/")
def read_root():
    return {
        "message": "Welcome to the Knee Rehab Platform API",
        "status": "running"
    }


# ---------------------------
# WebSocket for Sensor Data
# ---------------------------
@app.websocket("/ws/sensor-stream")
async def websocket_sensor_stream(websocket: WebSocket):
    await websocket.accept()
    print("🔌 Sensor WebSocket connected")

    try:
        while True:
            data = await websocket.receive_text()

            # Future logic:
            # - process IMU / EMG / FSR sensor values
            # - compute ROM
            # - send feedback

            await websocket.send_text(f"Received sensor data: {data}")

    except WebSocketDisconnect:
        print("🔌 Sensor WebSocket disconnected")

    except Exception as e:
        print("WebSocket error:", e)