"""
Simple API endpoint to serve wellness history from JSON files
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pathlib import Path
import json
from typing import List, Dict, Any

app = FastAPI()

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

WELLNESS_DIR = Path("wellness")

@app.get("/api/wellness/history")
async def get_all_wellness_history() -> List[Dict[str, Any]]:
    """Get ALL wellness history from all users"""
    all_entries = []
    
    if not WELLNESS_DIR.exists():
        return []
    
    # Read all *_wellness_log.json files
    for json_file in WELLNESS_DIR.glob("*_wellness_log.json"):
        try:
            with open(json_file, 'r') as f:
                user_data = json.load(f)
                
            # Extract username from filename (e.g., "Steve_wellness_log.json" -> "Steve")
            user_name = json_file.stem.replace("_wellness_log", "")
            
            # Add username to each entry
            for entry in user_data:
                entry['userName'] = user_name
                all_entries.append(entry)
                
        except Exception as e:
            print(f"Error reading {json_file}: {e}")
            continue
    
    # Sort by timestamp (newest first)
    all_entries.sort(key=lambda x: x.get('timestamp', ''), reverse=True)
    
    return all_entries

@app.get("/api/wellness/history/{user_name}")
async def get_user_wellness_history(user_name: str) -> List[Dict[str, Any]]:
    """Get wellness history for a specific user"""
    user_file = WELLNESS_DIR / f"{user_name}_wellness_log.json"
    
    if not user_file.exists():
        raise HTTPException(status_code=404, detail=f"No history found for user: {user_name}")
    
    try:
        with open(user_file, 'r') as f:
            data = json.load(f)
        
        # Add userName to each entry
        for entry in data:
            entry['userName'] = user_name
            
        return data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
