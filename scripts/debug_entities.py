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
        # response.raise_for_status() # Let's see the body if it fails
        return response.json()
    except Exception as e:
        return {"success": False, "error": str(e)}

if __name__ == "__main__":
    sql = """
    CREATE TABLE entities (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        org_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        type TEXT CHECK (type IN ('PLANT', 'WAREHOUSE', 'OFFICE')),
        is_sourcing_independent BOOLEAN DEFAULT TRUE,
        default_bill_to_id UUID REFERENCES entities(id), 
        default_ship_to_id UUID REFERENCES entities(id),
        city_region TEXT,
        physical_address TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
    """
    print("Executing entities table creation...")
    res = execute_query(sql)
    print(f"Result: {json.dumps(res, indent=2)}")
