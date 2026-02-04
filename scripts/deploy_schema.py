import requests
import json
import urllib3
import time
import re

# Suppress insecure request warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

BASE_URL = "https://indsource.aradhya.gs"

def execute_query(sql, retries=3):
    url = f"{BASE_URL}/api/query"
    payload = {"sql": sql}
    headers = {"Content-Type": "application/json"}
    
    for attempt in range(retries):
        try:
            response = requests.post(url, data=json.dumps(payload), headers=headers, verify=False, timeout=30)
            if response.status_code == 200:
                return response.json()
            else:
                print(f"Server Error {response.status_code} on attempt {attempt+1}. Retrying...")
                time.sleep(2)
        except Exception as e:
            print(f"Request Error on attempt {attempt+1}: {e}. Retrying...")
            time.sleep(2)
            
    return {"success": False, "error": "Max retries exceeded"}

def deploy_schema():
    print("Reading schema.sql...")
    with open("C:/Users/sakth/.gemini/antigravity/brain/6c15680d-b126-4a4c-a7b0-257e45f292d1/schema.sql", "r") as f:
        schema_sql = f.read()

    # Split into individual statements based on semicolon
    # Caution: This handles simple SQL without procedural blocks well.
    statements = [s.strip() for s in schema_sql.split(";") if s.strip()]
    
    print(f"Found {len(statements)} statements to execute.")
    
    for i, stmt in enumerate(statements):
        print("-" * 20)
        print(f"[{i+1}/{len(statements)}] Executing: {stmt[:100]}...")
        res = execute_query(stmt + ";") # Add semicolon back
        if res.get('success'):
            print(f"Result: SUCCESS ({res.get('command', 'OK')})")
        else:
            print(f"Result: FAILED - {res.get('error')}")
            # We continue if it's a DROP that failed because the table might not exist
            if not stmt.upper().startswith("DROP"):
                print("ABORTING deployment due to critical error.")
                break

if __name__ == "__main__":
    try:
        deploy_schema()
    except Exception as e:
        print(f"CRITICAL ERROR: {e}")
