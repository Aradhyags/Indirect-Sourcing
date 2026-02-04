import requests
import json
import urllib3

# Suppress insecure request warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

BASE_URL = "https://indsource.aradhya.gs"

def execute_query(sql):
    url = f"{BASE_URL}/api/query"
    payload = {"sql": sql}
    headers = {"Content-Type": "application/json"}
    
    try:
        response = requests.post(url, data=json.dumps(payload), headers=headers, verify=False)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        print(f"Error executing query: {e}")
        return {"success": False, "error": str(e)}

def seed_db():
    print("Reading seed.sql...")
    with open("C:/Users/sakth/.gemini/antigravity/brain/6c15680d-b126-4a4c-a7b0-257e45f292d1/seed.sql", "r") as f:
        seed_sql = f.read()

    print("Seeding data...")
    res = execute_query(seed_sql)
    print(f"Result: {res}")

if __name__ == "__main__":
    try:
        seed_db()
    except Exception as e:
        print(f"CRITICAL ERROR: {e}")
