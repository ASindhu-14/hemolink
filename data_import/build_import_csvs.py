import json
from pathlib import Path

import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Dataset.csv"
OUT_DIR = ROOT / "data_import"


BLOOD_GROUP_MAP = {
    "O Positive": "O+",
    "O Negative": "O-",
    "A Positive": "A+",
    "A Negative": "A-",
    "B Positive": "B+",
    "B Negative": "B-",
    "AB Positive": "AB+",
    "AB Negative": "AB-",
    "A1 Positive": "A1+",
    "A1B Positive": "A1B+",
    "A2 Positive": "A2+",
    "A2 Negative": "A2-",
    "A2B Positive": "A2B+",
    "A2B Negative": "A2B-",
    "Bombay Blood Group": "Bombay",
    "Do not Know": "",
}


def clean_id(value):
    if pd.isna(value):
        return ""
    return str(value).replace("\\x", "").strip()


def clean_blood_group(value):
    if pd.isna(value):
        return ""
    return BLOOD_GROUP_MAP.get(str(value).strip(), str(value).strip())


def clean_status(value):
    if pd.isna(value):
        return "inactive"
    value = str(value).strip().lower()
    if value == "active":
        return "active"
    if value == "available":
        return "available"
    return "inactive"


def clean_bool(value):
    if pd.isna(value):
        return False
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in {"true", "1", "yes", "y"}


def is_blood_compatible(patient_blood_group, donor_blood_group):
    compatibility = {
        "O-": {"O-"},
        "O+": {"O-", "O+"},
        "A-": {"O-", "A-"},
        "A+": {"O-", "O+", "A-", "A+"},
        "B-": {"O-", "B-"},
        "B+": {"O-", "O+", "B-", "B+"},
        "AB-": {"O-", "A-", "B-", "AB-"},
        "AB+": {"O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"},
    }
    return donor_blood_group in compatibility.get(patient_blood_group, set())


def role_rank(role):
    return {
        "Bridge Donor": 0,
        "Emergency Donor": 1,
        "Volunteer": 2,
    }.get(role, 99)


def main():
    df = pd.read_csv(SOURCE)
    df["user_id_clean"] = df["user_id"].map(clean_id)
    df["bridge_id_clean"] = df["bridge_id"].map(clean_id)
    df["blood_group_clean"] = df["blood_group"].map(clean_blood_group)
    df["bridge_blood_group_clean"] = df["bridge_blood_group"].map(clean_blood_group)
    df["status_clean"] = df["user_donation_active_status"].map(clean_status)
    df["role_status_clean"] = df["role_status"].map(clean_bool)
    df["bridge_status_clean"] = df["bridge_status"].map(clean_bool)

    donor_roles = ["Bridge Donor", "Emergency Donor", "Volunteer"]
    donors = df[df["role"].isin(donor_roles)].copy()
    donors_flat = pd.DataFrame({
        "user_id": donors["user_id_clean"],
        "role": donors["role"],
        "bridge_id": donors["bridge_id_clean"],
        "blood_group": donors["blood_group_clean"],
        "gender": donors["gender"].fillna(""),
        "latitude": donors["latitude"],
        "longitude": donors["longitude"],
        "donor_type": donors["donor_type"].fillna(""),
        "eligibility_status": donors["eligibility_status"].fillna("eligible"),
        "status": donors["status_clean"],
        "role_status": donors["role_status_clean"],
        "bridge_status": donors["bridge_status_clean"],
        "last_contacted_date": donors["last_contacted_date"].fillna(""),
        "last_donation_date": donors["last_donation_date"].fillna(""),
        "next_eligible_date": donors["next_eligible_date"].fillna(""),
        "donations_till_date": donors["donations_till_date"].fillna(0).astype(float),
        "cycle_of_donations": donors["cycle_of_donations"].fillna(0).astype(int),
        "total_calls": donors["total_calls"].fillna(0).astype(int),
        "calls_to_donations_ratio": donors["calls_to_donations_ratio"].fillna(""),
        "inactive_trigger_comment": donors["inactive_trigger_comment"].fillna(""),
    })
    donors_flat["role_rank"] = donors_flat["role"].map(role_rank)
    donors_out = (
        donors_flat
        .sort_values(["user_id", "role_rank", "bridge_id"])
        .drop_duplicates("user_id", keep="first")
        .drop(columns=["role_rank"])
    )

    donor_affiliations_out = donors_flat[["user_id", "role", "bridge_id"]].copy()
    donor_affiliations_out = donor_affiliations_out[donor_affiliations_out["bridge_id"] != ""]
    donor_affiliations_out["affiliation_id"] = (
        donor_affiliations_out["user_id"] + "#" +
        donor_affiliations_out["role"].str.replace(" ", "_").str.lower() + "#" +
        donor_affiliations_out["bridge_id"]
    )
    donor_affiliations_out = donor_affiliations_out[
        ["affiliation_id", "user_id", "role", "bridge_id"]
    ].drop_duplicates()

    patients = df[df["role"].eq("Patient")].copy()
    patients_out = pd.DataFrame({
        "patient_user_id": patients["user_id_clean"],
        "bridge_id": patients["bridge_id_clean"],
        "blood_group": patients["blood_group_clean"],
        "gender": patients["gender"].fillna(""),
        "latitude": patients["latitude"],
        "longitude": patients["longitude"],
        "quantity_required": patients["quantity_required"].fillna(1).astype(float),
        "last_transfusion_date": patients["last_transfusion_date"].fillna(""),
        "expected_next_transfusion_date": patients["expected_next_transfusion_date"].fillna(""),
        "frequency_in_days": patients["frequency_in_days"].fillna(0).astype(int),
        "last_bridge_donation_date": patients["last_bridge_donation_date"].fillna(""),
        "status": patients["status"].fillna("active"),
        "bridge_status": patients["bridge_status_clean"],
        "role_status": patients["role_status_clean"],
    })

    bridge_donors = donors_out[
        (donors_out["role"] == "Bridge Donor") &
        (donors_out["bridge_id"] != "")
    ].copy()
    bridge_patients = patients_out[patients_out["bridge_id"] != ""].copy()

    mappings = bridge_donors.merge(
        bridge_patients[["bridge_id", "patient_user_id", "blood_group"]],
        on="bridge_id",
        how="inner",
        suffixes=("_donor", "_patient"),
    )
    mappings_out = pd.DataFrame({
        "bridge_mapping_id": mappings["bridge_id"] + "#" + mappings["patient_user_id"] + "#" + mappings["user_id"],
        "bridge_id": mappings["bridge_id"],
        "patient_user_id": mappings["patient_user_id"],
        "donor_user_id": mappings["user_id"],
        "donor_blood_group": mappings["blood_group_donor"],
        "patient_blood_group": mappings["blood_group_patient"],
        "donor_status": mappings["status"],
        "eligibility_status": mappings["eligibility_status"],
        "last_donation_date": mappings["last_donation_date"].fillna(""),
        "next_eligible_date": mappings["next_eligible_date"].fillna(""),
        "total_calls": mappings["total_calls"],
        "calls_to_donations_ratio": mappings["calls_to_donations_ratio"].fillna(""),
        "availability_status": "pending_sms_check",
        "is_blood_compatible": [
            is_blood_compatible(patient_bg, donor_bg)
            for patient_bg, donor_bg in zip(mappings["blood_group_patient"], mappings["blood_group_donor"])
        ],
        "is_currently_eligible": mappings["eligibility_status"].eq("eligible"),
        "is_active": mappings["status"].eq("active"),
        "priority_tier": "bridge",
    })

    bridge_summary = mappings_out.groupby("bridge_id").agg(
        patient_count=("patient_user_id", "nunique"),
        bridge_donor_count=("donor_user_id", "nunique"),
    ).reset_index()

    donors_out.to_csv(OUT_DIR / "donors_import.csv", index=False)
    donor_affiliations_out.to_csv(OUT_DIR / "donor_affiliations_import.csv", index=False)
    patients_out.to_csv(OUT_DIR / "patients_import.csv", index=False)
    mappings_out.to_csv(OUT_DIR / "bridge_mappings_import.csv", index=False)
    bridge_summary.to_csv(OUT_DIR / "bridge_summary.csv", index=False)

    manifest = {
        "source": str(SOURCE.name),
        "donors_import_rows": int(len(donors_out)),
        "donor_affiliations_import_rows": int(len(donor_affiliations_out)),
        "patients_import_rows": int(len(patients_out)),
        "bridge_mappings_import_rows": int(len(mappings_out)),
        "bridge_mappings_ready_now_rows": int(
            (
                mappings_out["is_blood_compatible"] &
                mappings_out["is_currently_eligible"] &
                mappings_out["is_active"]
            ).sum()
        ),
        "bridge_summary_rows": int(len(bridge_summary)),
        "roles_in_donors_import": donors_out["role"].value_counts().to_dict(),
    }
    (OUT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
