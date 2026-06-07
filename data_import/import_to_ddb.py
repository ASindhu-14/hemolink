import os
import csv
import sys
from pathlib import Path
from decimal import Decimal

# Verify boto3 is installed
try:
    import boto3
    from botocore.exceptions import ClientError
except ImportError:
    print("Error: 'boto3' is required to run this script.")
    print("Please install it in your terminal by running: pip install boto3")
    sys.exit(1)

# Paths configuration
ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data_import"

# Load local environment variables from .env if present
def load_local_env():
    possible_envs = [
        ROOT / ".env",
        ROOT / "frontend" / ".env"
    ]
    for env_path in possible_envs:
        if env_path.exists():
            with open(env_path, "r", encoding="utf-8") as f:
                for line in f:
                    line = line.strip()
                    if not line or line.startswith("#"):
                        continue
                    if "=" in line:
                        k, v = line.split("=", 1)
                        k = k.strip()
                        v = v.strip().strip("'\"")
                        os.environ[k] = v

load_local_env()

# Initialize DynamoDB Resource
AWS_REGION = os.getenv("AWS_DEFAULT_REGION", "us-east-1")
dynamodb = boto3.resource("dynamodb", region_name=AWS_REGION)

# Target Table Name (defaults to 'Donors')
DONORS_TABLE = os.getenv("DONORS_TABLE", "Donors")

def import_donors_to_aws():
    file_path = DATA_DIR / "donors_import.csv"
    if not file_path.exists():
        print("❌ File donors_import.csv not found. Please run build_import_csvs.py first!")
        return

    print(f"\n🚀 Ingesting donors into live AWS DynamoDB table '{DONORS_TABLE}'...")
    
    try:
        table = dynamodb.Table(DONORS_TABLE)
        donors_to_load = []
        
        with open(file_path, mode="r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                user_id = row.get("user_id")
                if not user_id:
                    continue

                # Translate CSV columns directly to match your live DynamoDB schema
                donor_item = {
                    "user_id": user_id,
                    "blood_group": row.get("blood_group") or "O+",
                    "bridge_id": row.get("bridge_id") or "manual",
                    "donor_type": (row.get("donor_type") or "regular").lower(),
                    "eligibility_status": row.get("eligibility_status") or "eligible",
                    "gender": (row.get("gender") or "male").lower(),
                    "status": (row.get("status") or "available").lower(),
                    "role": "donor",
                    "role_status": "active" if row.get("role_status").lower() == "true" else "inactive",
                    
                    # Numeric values
                    "latitude": Decimal(str(row.get("latitude"))) if row.get("latitude") else Decimal("12.9716"),
                    "longitude": Decimal(str(row.get("longitude"))) if row.get("longitude") else Decimal("77.5946"),
                    "donations_count": int(float(row.get("donations_till_date"))) if row.get("donations_till_date") else 0,
                    "total_calls": int(row.get("total_calls")) if row.get("total_calls") else 0,
                    "calls_to_donation_ratio": Decimal(str(row.get("calls_to_donations_ratio"))) if row.get("calls_to_donations_ratio") else Decimal("0.0"),
                    
                    # Dates (renamed mapping)
                    "last_contact": row.get("last_contacted_date") or "2026-06-01",
                    "last_donation": row.get("last_donation_date") or "2025-12-01",
                    "next_eligible": row.get("next_eligible_date") or "2026-03-01",
                }
                donors_to_load.append(donor_item)

        print(f"   Parsed {len(donors_to_load)} donors from CSV. Uploading to AWS...")

        # Batch write items in chunks of 25 (DynamoDB limit)
        count = 0
        with table.batch_writer() as batch:
            for item in donors_to_load:
                batch.put_item(Item=item)
                count += 1
                if count % 500 == 0:
                    print(f"   ⚡ Uploaded {count}/{len(donors_to_load)} records...")
        
        print(f"✅ Successfully loaded {count} items into DynamoDB '{DONORS_TABLE}' table!")

    except ClientError as e:
        print(f"❌ AWS Client Error: {e.response['Error']['Message']}")
        print("👉 Make sure your credentials are set up and the table name is correct.")
    except Exception as e:
        import traceback
        print(f"❌ Unexpected Error: {str(e)}")
        traceback.print_exc()

if __name__ == "__main__":
    print("HemoLink Live Dataset Uploader")
    print("==============================")
    print(f"Using AWS Region: {AWS_REGION}")
    
    import_donors_to_aws()
    
    print("\nSeeding operations completed.")
