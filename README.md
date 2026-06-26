# RehabKnee: Smart Knee Rehabilitation System

RehabKnee is a smart knee rehabilitation platform designed to help patients monitor and log their recovery progress under the guidance of a physiotherapist. The system utilizes wearable sensors (IMUs and FSRs) connected to an ESP32 microcontroller, streaming real-time knee flexion angle and joint force data directly to a Supabase database. A modern Next.js frontend web application displays this data, allowing physiotherapists to assign personalized plans and patients to perform exercises with live biofeedback.

## System Flowchart

Below is the system data flow architecture diagram:

![System Flowchart](images/block_diagram.png)

---

## Problem Statement

During post-operative or conservative knee rehabilitation (e.g., following ACL reconstruction or knee replacement), patients often struggle to perform exercises correctly at home. Without objective, quantitative feedback:
* Patients may under-flex or over-extend their knee, slowing recovery or risking re-injury.
* Physiotherapists lack precise longitudinal data to evaluate home exercise adherence and biomechanical progress.
* Joint loading (medial/lateral force balance) is rarely measured outside of clinical settings.

RehabKnee solves this by providing a low-cost wearable device that tracks joint angles and compression force loading in real-time, providing immediate visual feedback during sessions and tracking recovery over time.

---

## Features

* **Real-time Biomechanical Tracking:** Calculates knee flexion/extension range of motion (ROM) in degrees using dual MPU6050 IMUs.
* **Force Loading Measurement:** Measures medial and lateral force distribution on the knee joint using force-sensitive resistors (FSRs).
* **Automatic Session Pairing:** Firmware automatically fetches the active patient profile when a session starts.
* **Physiotherapist Dashboard:** Enables clinicians to register patients, assign rehabilitation plans (sets, reps, ROM targets), and view historical performance trends.
* **Patient Web Portal:** Provides real-time visual guidance, counting completed repetitions and tracking maximum range of motion achieved.
* **Secure Hybrid Backend:** Combines FastAPI (for structured routing, authentication, and logic) with direct Supabase real-time telemetry streaming.

---

## Hardware Components

* **Microcontroller:** ESP32 (facilitating dual-core processing, WiFi connection, and HTTPS communication).
* **Inertial Measurement Units (IMUs):** Dual MPU6050 sensors (one mounted on the thigh, one on the shin) communicating over the I2C bus.
* **Force Sensors:** Two Force-Sensitive Resistors (FSRs) positioned to monitor joint pressure distribution (medial and lateral).
* **Calibration & Alignment:** Calibrates angles automatically upon boot by establishing baseline gravity vectors while the leg is held straight.

---

## Software Stack

* **Firmware:** C++/Arduino (incorporating `WiFi.h`, `HTTPClient.h`, `ArduinoJson.h`, and `MPU6050_tockn.h`).
* **Frontend:** Next.js, React, TypeScript, TailwindCSS, Axios, Supabase Client SDK.
* **Backend:** Python, FastAPI, Pydantic, Supabase Python Client, JWT (jose), Bcrypt, Uvicorn.
* **Database:** Supabase (PostgreSQL with Real-time replication enabled).

---

## Repository Structure

```text
RehabKnee/
├── firmware/
│   └── arduino/
│       └── rehabknee.ino            # ESP32 Arduino firmware sketch
├── frontend/                        # Next.js web application
│   ├── app/                         # Pages (Login, Register, Patient, Physio dashboards)
│   ├── components/                  # Reusable React components
│   ├── lib/                         # Supabase client instantiation & demo config
│   ├── services/                    # Axios API service integrations
│   ├── package.json                 # Node package manager dependencies
│   └── .env.local.example           # Frontend environment variables template
├── backend/                         # FastAPI Python web server
│   ├── routes/                      # API routing (auth, patients, exercises, analytics)
│   ├── services/                    # Business logic (auth_service, biomechanics)
│   ├── models/                      # Pydantic schemas and models
│   ├── database/                    # Database connectors (Supabase integration)
│   ├── main.py                      # FastAPI app entry point
│   ├── requirements.txt             # Python backend dependencies list
│   └── .env.example                 # Backend environment variables template
├── images/                          # Hardware and dashboard image gallery
└── LICENSE                          # MIT License
```

---

## Installation & Setup

### 1. Supabase Database Configuration
Before running the frontend or backend, set up a Supabase project:
1. Create a new project in the [Supabase Dashboard](https://supabase.com/).
2. Create the following database tables using the SQL editor:
   * **`active_hardware`**: Pairs devices to active patients.
     * Columns: `device_id` (text, primary key), `patient_id` (uuid, nullable).
   * **`sensor_telemetry`**: Stores real-time stream data from the ESP32.
     * Columns: `id` (int8, primary key, auto-generated), `patient_id` (uuid), `arduino_timestamp` (int8), `knee_angle` (float8), `force_medial` (float8), `force_lateral` (float8), `thigh_x` (float8), `thigh_y` (float8), `thigh_z` (float8), `shin_x` (float8), `shin_y` (float8), `shin_z` (float8), `created_at` (timestamp with timezone).
   * **`patients`**: Links patient credentials and profile info.
   * **`exercise_plans`** and **`exercise_sessions`**: Tracks scheduled programs and historical session scores.
3. Disable RLS or configure appropriate RLS policies for sensor telemetry inserts, and enable the PostgreSQL publication for **realtime** updates on `sensor_telemetry` (using backend SQL scripts like `backend/enable_realtime.sql` as reference).

---

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows
   .\venv\Scripts\activate
   # On macOS/Linux
   source venv/bin/activate
   ```
3. Install the dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the `.env.example` file and fill in your Supabase credentials:
   ```bash
   cp .env.example .env
   ```
5. Run the FastAPI development server:
   ```bash
   uvicorn main:app --host 127.0.0.1 --port 8001 --reload
   ```

---

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Copy the `.env.local.example` file and fill in your Supabase credentials:
   ```bash
   cp .env.local.example .env.local
   ```
4. Run the Next.js development server:
   ```bash
   npm run dev
   ```
5. Access the app in your browser at `http://localhost:3000`.

---

### 4. Firmware Upload
1. Open `firmware/arduino/rehabknee.ino` in the Arduino IDE.
2. Install required Arduino libraries:
   * `ArduinoJson` (v6 or higher)
   * `MPU6050_tockn`
3. Update the firmware configuration block with your local WiFi credentials and Supabase endpoints:
   ```cpp
   #define WIFI_SSID     "YOUR_WIFI_SSID"
   #define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
   #define SUPABASE_ANON_KEY    "YOUR_SUPABASE_ANON_KEY"
   #define DB_TELEMETRY_URL     "https://YOUR_SUPABASE_PROJECT_ID.supabase.co/rest/v1/sensor_telemetry"
   #define DB_ACTIVE_DEVICE_URL "https://YOUR_SUPABASE_PROJECT_ID.supabase.co/rest/v1/active_hardware?device_id=eq.esp32_brace_1&select=patient_id"
   ```
4. Connect your ESP32 board, select the appropriate board profile and COM port, and upload the sketch.

---

## Usage

1. **Patient Activation:** In the frontend portal, the patient logs in and navigates to their active training page. This flags the hardware pairing in Supabase (`active_hardware` table).
2. **Device Boot & Calibration:** Keep the brace straight and still. Power on the ESP32. The device connects to WiFi, syncs time via NTP, and performs gravity-vector calibration to set sensor offsets.
3. **Data Acquisition:** The ESP32 polls the active patient ID from Supabase. If paired, it starts reading data from the IMUs and FSRs, computing flexion angles and forces, and POSTing them to the database at 10 Hz.
4. **Live Visualization:** The Next.js frontend listens for real-time telemetry from Supabase, updates progress metrics, and registers completed repetitions when target angles are reached.

---

## Project Gallery

This section displays photographs and screenshots of the RehabKnee system, showcasing the hardware setup, telemetry charts, and software user interfaces.

### Supported Gallery Images:
* **Overall Hardware Setup**: `images/hardware_setup.jpg` (Complete wearable brace assembly)
* **MediaPipe Pose Detection**: `images/mediapipe_detection.png` (Computer-vision joint angle tracking comparison)
* **System Landing Page**: `images/opening_page.png` (RehabKnee welcome/landing screen)
* **Physiotherapist Dashboard**: `images/physiotherapist_dashboard.png` (Clinician patient overview and status)
* **Create Patient Screen**: `images/create_patient_tab.png` (Physiotherapist tab to register a new patient)
* **Assign Exercise Plan**: `images/assign_exercise_tab.png` (Physiotherapist tab to set exercise targets)
* **Patient Session Interface**: `images/patient_dashboard.png` (Live patient biofeedback and exercise counter)
* **Patient Analytics Dashboard**: `images/patient_analytics.png` (Historical recovery telemetry charts and logs)
* **System Block Diagram**: `images/block_diagram.png` (Data flow architecture and hardware-to-cloud streams)

### Project Gallery Layout

| Hardware Setup & Tracking | Software & Dashboards |
| --- | --- |
| ![Overall Hardware Setup](images/hardware_setup.jpg) <br> *Overall RehabKnee wearable brace assembly* | ![Opening Page](images/opening_page.png) <br> *RehabKnee portal access/landing screen* |
| ![MediaPipe Pose Detection](images/mediapipe_detection.png) <br> *Computer-vision joint angle tracking validation* | ![Physiotherapist Dashboard](images/physiotherapist_dashboard.png) <br> *Physiotherapist overview showing active patient files* |
| ![System Block Diagram](images/block_diagram.png) <br> *Esp32 microcontroller to Supabase cloud flow diagram* | ![Patient Session Interface](images/patient_dashboard.png) <br> *Patient real-time exercise biofeedback panel* |
| ![Create Patient Screen](images/create_patient_tab.png) <br> *Clinician form for onboarding new patients* | ![Patient Analytics Dashboard](images/patient_analytics.png) <br> *Historical recovery telemetry charts and sessions log* |
| ![Assign Exercise Plan](images/assign_exercise_tab.png) <br> *Interface for setting exercise goals and ranges* | |

---

## Future Improvements

* **On-device ROM Analysis:** Offload flexion-angle calculations to DSP filters on the microcontroller to decrease communication latency.
* **Offline Logging:** Integrate SD card backup logging to preserve training sessions during WiFi dropouts.
* **Advanced Biomechanical Modeling:** Incorporate gyroscopic calibration adjustments to maintain angular accuracy during rapid movement.
* **Low-Power Mode:** Implement ESP32 deep-sleep sequences during system idle intervals.
