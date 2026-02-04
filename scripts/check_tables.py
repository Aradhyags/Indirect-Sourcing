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

if __name__ == "__main__":
    sql = "SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
    res = execute_query(sql)
    if res.get('success'):
        tables = [row['tablename'] for row in res.get('rows', [])]
        print("DATABASE TABLES:")
        for t in tables:
            print(f"- {t}")
    else:
        print(f"Failed to fetch tables: {res}")
