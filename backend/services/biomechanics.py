import numpy as np

def process_sensor_data(sensor_data, config):
    if not sensor_data or len(sensor_data) < 2:
        return {
            "error": "Insufficient sensor data (require at least 2 data points)."
        }

    # Extract arrays
    try:
        angles = np.array([d["knee_angle"] for d in sensor_data], dtype=float)
        forces_med = np.array([d["force_medial"] for d in sensor_data], dtype=float)
        forces_lat = np.array([d["force_lateral"] for d in sensor_data], dtype=float)
        
        # Guard against zero timestamp collision
        ts = np.array([float(d["arduino_timestamp"]) for d in sensor_data])
        if len(ts) > 1 and ts[-1] == ts[0]:
            ts = np.arange(len(ts), dtype=float) * 100.0 # Make chronological if faulty
            
        time = ts / 1000.0
    except KeyError as e:
        return {"error": f"Missing expected sensor key: {str(e)}"}

    if len(time) < 2:
        return {"error": "Insufficient timestamps calculated"}

    # 1. Kinematics
    rom = np.max(angles) - np.min(angles)
    peak = np.max(angles)

    time_diffs = np.diff(time)
    time_diffs[time_diffs == 0] = 0.001
    
    velocity = np.gradient(angles, time)
    acceleration = np.gradient(velocity, time)
    jerk = np.gradient(acceleration, time)

    rms_jerk = np.sqrt(np.mean(jerk**2))
    
    threshold = float(config.get("threshold_angle", 45))
    tut = np.sum(angles > threshold) * np.mean(time_diffs)

    # 2. Loading
    load_diff = np.abs(forces_med - forces_lat)
    total_forces = forces_med + forces_lat
    symmetry_array = np.where(total_forces > 0, forces_med / total_forces, 0.5)
    symmetry = np.mean(symmetry_array)
    
    # 3. Stability
    angle_std = np.std(angles)

    # 4. Fatigue
    half = max(1, len(angles) // 2)
    rom_start = np.max(angles[:half]) - np.min(angles[:half])
    rom_end = np.max(angles[half:]) - np.min(angles[half:])
    rom_drop = rom_start - rom_end

    jerk_start = np.mean(np.abs(jerk[:half]))
    jerk_end = np.mean(np.abs(jerk[half:]))
    jerk_increase = jerk_end - jerk_start

    fatigue_index = rom_drop + jerk_increase + np.mean(load_diff)
    fatigue_index = max(0.0, float(fatigue_index))

    # 5. Functional Rep Count
    reps = 0
    above = angles > threshold
    for i in range(1, len(above)):
        if above[i] and not above[i-1]:
            reps += 1

    # 6. Scoring Execution
    target_rom = float(config.get("target_rom", 90))
    safe_velocity = float(config.get("safe_velocity", 40))
    max_load = float(config.get("max_load", 0.7))

    rom_score = (peak / (target_rom + 1e-6)) * 100
    
    avg_velocity = np.mean(np.abs(velocity))
    velocity_score = 100 - (abs(avg_velocity - safe_velocity) / (safe_velocity + 1e-6) * 100)

    max_jerk = np.max(np.abs(jerk))
    # Original jerk scale preserved, but mapped directly to smoothness bounds
    normalized_jerk = min(float(rms_jerk) / 5.0, 100.0)
    smoothness_score = max(0.0, min(100.0, 100.0 - normalized_jerk))
    
    jerk_score = smoothness_score # Map legacy internal variables
    
    mq_score = (velocity_score + jerk_score) / 2

    avg_load_diff = np.mean(load_diff)
    load_score = 100 - (avg_load_diff / (max_load + 1e-6) * 100)

    stability_score = 100 - (angle_std * 10)
    stability_score = max(0, min(100, stability_score))
    
    fatigue_score = 100 - fatigue_index

    # Boundary Clamp Function
    def clamp(x):
        return max(0.0, min(100.0, float(x)))

    rom_score = clamp(rom_score)
    mq_score = clamp(mq_score)
    load_score = clamp(load_score)
    stability_score = clamp(stability_score)
    fatigue_score = clamp(fatigue_score)

    final_score = (
        0.30 * rom_score +
        0.20 * mq_score +
        0.20 * load_score +
        0.15 * stability_score +
        0.15 * fatigue_score
    )
    final_score = max(10.0, min(100.0, float(final_score)))

    # Outputs MUST be native Python types for JSON Serialization explicitly
    return {
        "rom": float(rom),
        "peak": float(peak),
        "velocity_avg": float(avg_velocity),
        "jerk_rms": float(rms_jerk),
        "reps": int(reps),
        "symmetry": float(symmetry),
        "fatigue_index": float(fatigue_index),
        "tut": float(tut),
        "sub_scores": {
            "rom_score": float(rom_score),
            "mq_score": float(mq_score),
            "load_score": float(load_score),
            "stability_score": float(stability_score),
            "fatigue_score": float(fatigue_score),
            "smoothness_score": float(smoothness_score)
        },
        "feedback_data": {
            "velocity": float(avg_velocity),
            "safe_velocity": float(safe_velocity),
            "load_diff": float(avg_load_diff),
            "load_threshold": float(max_load)
        },
        "final_score": float(final_score),
        "timestamp_analyzed": int(time[-1] * 1000) if len(time) else 0
    }