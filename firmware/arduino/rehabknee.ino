#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <MPU6050_tockn.h>
#include "time.h"

// ─── WIFI ────────────────────────────────────────────────────────────────────
#define WIFI_SSID     "YOUR_WIFI_SSID"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"

// ─── SUPABASE ────────────────────────────────────────────────────────────────
// Replace with your own Supabase project credentials
#define SUPABASE_ANON_KEY    "YOUR_SUPABASE_ANON_KEY"
#define DB_TELEMETRY_URL     "https://YOUR_SUPABASE_PROJECT_ID.supabase.co/rest/v1/sensor_telemetry"
#define DB_ACTIVE_DEVICE_URL "https://YOUR_SUPABASE_PROJECT_ID.supabase.co/rest/v1/active_hardware?device_id=eq.esp32_brace_1&select=patient_id"

// ─── HARDWARE PINS ───────────────────────────────────────────────────────────
MPU6050 imuThigh(Wire);
MPU6050 imuShin(Wire);
const int fsrMedialPin  = 34;
const int fsrLateralPin = 35;

// ─── STATE ───────────────────────────────────────────────────────────────────
float thighOffset = 0;
float shinOffset  = 0;
float prevKnee    = 0;  // EMA smoother

// ─── PATIENT FETCH ───────────────────────────────────────────────────────────
String getActivePatientID() {
  String activePatient = "";
  if (WiFi.status() != WL_CONNECTED) return activePatient;

  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient https;

  if (https.begin(client, DB_ACTIVE_DEVICE_URL)) {
    https.addHeader("apikey", SUPABASE_ANON_KEY);
    https.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON_KEY);

    int code = https.GET();
    if (code == 200) {
      String payload = https.getString();
      StaticJsonDocument<256> doc;
      deserializeJson(doc, payload);
      if (doc.size() > 0 && !doc[0]["patient_id"].isNull()) {
        activePatient = doc[0]["patient_id"].as<String>();
      }
    }
    https.end();
  }
  return activePatient;
}

// ─── SETUP ───────────────────────────────────────────────────────────────────
void setup() {
  Serial.begin(115200);

  // WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print("."); delay(500);
  }
  Serial.println("\n✅ WiFi Connected");

  // Time sync
  configTime(0, 0, "pool.ntp.org");
  time_t now = time(nullptr);
  while (now < 100000) { delay(500); now = time(nullptr); }

  // IMU Init
  Wire.begin(21, 22);
  Wire.setClock(100000);
  imuThigh.begin();
  imuShin.begin();

  // Accel-Based Calibration (no gyro drift)
  Serial.println("🔴 KEEP LEG STRAIGHT & STILL...");
  delay(2000);

  float thighSum = 0, shinSum = 0;
  const int samples = 300;
  for (int i = 0; i < samples; i++) {
    imuThigh.update();
    imuShin.update();
    thighSum += atan2(imuThigh.getAccY(), imuThigh.getAccZ()) * 180.0 / PI;
    shinSum  += atan2(imuShin.getAccY(),  imuShin.getAccZ())  * 180.0 / PI;
    delay(10);
  }
  thighOffset = thighSum / samples;
  shinOffset  = shinSum  / samples;

  Serial.println("✅ Calibration Done. System Ready 🚀");
}

// ─── LOOP ────────────────────────────────────────────────────────────────────
void loop() {

  // 1. Get active patient from web portal
  String currentPatient = getActivePatientID();
  if (currentPatient == "") {
    Serial.println("⏳ Waiting for patient to open Calibration/Session page...");
    delay(2000);
    return;
  }

  // 2. Read IMU sensors
  imuThigh.update();
  imuShin.update();

  float thighAngle = atan2(imuThigh.getAccY(), imuThigh.getAccZ()) * 180.0 / PI;
  float shinAngle  = atan2(imuShin.getAccY(),  imuShin.getAccZ())  * 180.0 / PI;

  float thighCorr = thighAngle - thighOffset;
  float shinCorr  = shinAngle  - shinOffset;

  // 3. Calculate knee angle with EMA smoothing
  float kneeRaw      = shinCorr - thighCorr;
  float kneeFiltered = 0.9 * prevKnee + 0.1 * kneeRaw;
  prevKnee = kneeFiltered;
  if (kneeFiltered < 0) kneeFiltered = -kneeFiltered;  // Always positive

  // 4. Read FSR force sensors
  float forceMedial  = analogRead(fsrMedialPin)  * 0.006;
  float forceLateral = analogRead(fsrLateralPin) * 0.006;

  unsigned long timestamp = millis();

  Serial.print("Thigh: "); Serial.print(thighCorr, 1);
  Serial.print(" | Shin: "); Serial.print(shinCorr, 1);
  Serial.print(" | Knee: "); Serial.print(kneeFiltered, 1);
  Serial.print("° | Patient: "); Serial.println(currentPatient.substring(0, 8) + "...");

  // 5. Build JSON — columns match Supabase sensor_telemetry schema exactly
  StaticJsonDocument<512> doc;
  doc["patient_id"]        = currentPatient;
  doc["arduino_timestamp"] = timestamp;
  doc["knee_angle"]        = kneeFiltered;
  doc["force_medial"]      = forceMedial;
  doc["force_lateral"]     = forceLateral;
  doc["thigh_x"]           = thighCorr;   // corrected thigh angle
  doc["thigh_y"]           = 0;
  doc["thigh_z"]           = 0;
  doc["shin_x"]            = shinCorr;    // corrected shin angle
  doc["shin_y"]            = 0;
  doc["shin_z"]            = 0;

  String payload;
  serializeJson(doc, payload);

  // 6. POST to Supabase
  if (WiFi.status() == WL_CONNECTED) {
    WiFiClientSecure client;
    client.setInsecure();
    HTTPClient https;

    if (https.begin(client, DB_TELEMETRY_URL)) {
      https.addHeader("Content-Type", "application/json");
      https.addHeader("apikey", SUPABASE_ANON_KEY);
      https.addHeader("Authorization", String("Bearer ") + SUPABASE_ANON_KEY);

      int code = https.POST(payload);
      if (code == 201) {
        Serial.println("  ✅ Sent OK");
      } else {
        Serial.printf("  ❌ HTTP %d: %s\n", code, https.getString().c_str());
      }
      https.end();
    }
  }                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          

  delay(100);  // 10 readings/second
}
