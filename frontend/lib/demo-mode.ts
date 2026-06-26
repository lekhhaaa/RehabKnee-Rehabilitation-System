// DEMO MODE – AUTHENTICATION BYPASSED FOR UI DEVELOPMENT
export const DEMO_MODE = false;

export const DEMO_PATIENT = {
  patientId: "DEMO_PATIENT",
  patientName: "Demo Patient",
  userRole: "patient",
  token: "DEMO_TOKEN"
};

export const DEMO_EXERCISES = [
  {
    plan_id: "demo_1",
    exercise_name: "Knee Flexion",
    target_rom_min: 40,
    target_rom_max: 90,
    reps: 10,
    sets: 3,
    hold_seconds: 5,
    rest_seconds: 10,
    schedule: "daily"
  },
  {
    plan_id: "demo_2",
    exercise_name: "Straight Leg Raise",
    target_rom_min: 20,
    target_rom_max: 60,
    reps: 12,
    sets: 3,
    hold_seconds: 5,
    rest_seconds: 10,
    schedule: "daily"
  }
];

export const DEMO_HISTORY = [
  {
    session_id: "s1",
    exercise_name: "Knee Flexion",
    reps_completed: 10,
    session_duration: "05:00",
    max_angle_achieved: 85,
    created_at: new Date().toISOString()
  },
  {
    session_id: "s2",
    exercise_name: "Straight Leg Raise",
    reps_completed: 12,
    session_duration: "04:30",
    max_angle_achieved: 58,
    created_at: new Date(Date.now() - 86400000).toISOString()
  }
];

export const DEMO_PROGRESS = [
  {
    session_id: "p1",
    max_angle_achieved: 88,
    reps_completed: 10,
    created_at: new Date().toISOString()
  },
  {
    session_id: "p2",
    max_angle_achieved: 85,
    reps_completed: 10,
    created_at: new Date(Date.now() - 86400000).toISOString()
  },
  {
    session_id: "p3",
    max_angle_achieved: 82,
    reps_completed: 8,
    created_at: new Date(Date.now() - 172800000).toISOString()
  }
];

export function initDemoMode() {
  if (DEMO_MODE) {
    localStorage.setItem("token", DEMO_PATIENT.token);
    localStorage.setItem("role", DEMO_PATIENT.userRole);
    localStorage.setItem("userRole", DEMO_PATIENT.userRole); // redundant but matches request
    localStorage.setItem("patient_id", DEMO_PATIENT.patientId);
    localStorage.setItem("patientId", DEMO_PATIENT.patientId); // redundant but matches request
    localStorage.setItem("username", DEMO_PATIENT.patientName);
    localStorage.setItem("patientName", DEMO_PATIENT.patientName); // redundant but matches request
  }
}
