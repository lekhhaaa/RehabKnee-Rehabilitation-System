from models.user_model import UserLogin, UserCreate
from database.supabase import get_db

def check_login(user: UserLogin):
    try:
        supabase = get_db()
        if supabase is None:
            return False, "Database connection error", None, None, None, None
        
        # Authenticate with Supabase
        print(f"DEBUG: Attempting login for {user.email}...")
        response = supabase.auth.sign_in_with_password({
            "email": str(user.email),
            "password": user.password
        })
        print(f"DEBUG: Supabase Auth Response received.")
        
        if not response.user:
            return False, "Invalid email or password", None, None, None, None
            
        token = response.session.access_token
        user_metadata = response.user.user_metadata or {}
        role = user_metadata.get("role", "Patient")
        print(f"DEBUG: User identity confirmed. Role: {role}")
        
        patient_id = None
        if role == "Patient":
            print(f"DEBUG: Linking patient profile...")
            res = supabase.table("patients").select("patient_id").eq("email", str(user.email)).execute()
            if res.data and len(res.data) > 0:
                patient_id = res.data[0].get("patient_id")
                print(f"DEBUG: Patient ID linked: {patient_id}")
            else:
                return False, "Patient profile not linked", None, None, None, str(user.email)
                
        print(f"DEBUG: Sign-in complete for {user.email}")
        return True, "Login successful", token, role, patient_id, str(user.email)
    except Exception as e:
        print(f"Login error: {str(e)}")
        error_msg = str(e)
        if "Invalid login credentials" in error_msg:
            return False, "Invalid email or password", None, None, None, None
        return False, f"Internal server error during login: {error_msg}", None, None, None, None

def create_user(user: UserCreate):
    try:
        supabase = get_db()
        if supabase is None:
            return False, "Database connection error", None, None
            
        role = user.role
        if role.lower() == "physio":
            role = "Physiotherapist"
        elif role.lower() == "patient":
            role = "Patient"
            
        username = user.username or str(user.email).split("@")[0]
        
        # Sign up with Supabase Auth
        response = supabase.auth.sign_up({
            "email": str(user.email),
            "password": user.password,
            "options": {
                "data": {
                    "role": role,
                    "username": username
                }
            }
        })
        
        token = response.session.access_token if response.session else "requires_confirmation"
        
        # Insert into our public.users table as well to keep track
        print("Auth success, inserting into public.users wrapper...")
        try:
            supabase.table("users").insert({
                "id": response.user.id,
                "email": str(user.email),
                "role": role,
                "username": username
            }).execute()
        except Exception as insert_e:
            print(f"Warning: Failed to insert into public.users wrapper table: {str(insert_e)}")
            # If this wrapper fails due to missing table/RLS, we still let patient DB logic proceed
        
        return True, "User created successfully", token, role
    except Exception as e:
        error_msg = str(e)
        print(f"Create user exception caught: {error_msg}")
        
        if "User already registered" in error_msg or "already exists" in error_msg.lower():
             return False, "Email already registered.", None, None
        if "password" in error_msg.lower():
             return False, "Password is too weak or invalid (min 6 chars).", None, None
             
        return False, f"Supabase sign_up failed: {error_msg}", None, None
