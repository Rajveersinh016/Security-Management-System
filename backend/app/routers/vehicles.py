from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
import random

from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.vehicle_entry import VehicleEntry
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.vehicle import VehicleEntryCreate, VehicleEntryOut
from app.utils.qr_code import generate_qr_code_base64

router = APIRouter(prefix="/vehicles", tags=["Vehicles"])


def generate_vehicle_code() -> str:
    today_str = datetime.utcnow().strftime("%Y%m%d")
    rand_num = random.randint(100, 999)
    return f"VEH-{today_str}-{rand_num}"


@router.get("", response_model=List[VehicleEntryOut])
def list_vehicles(
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(VehicleEntry)

    if status and status != "all":
        query = query.filter(VehicleEntry.status == status)

    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (VehicleEntry.vehicle_number.ilike(pattern)) |
            (VehicleEntry.driver_name.ilike(pattern)) |
            (VehicleEntry.pass_code.ilike(pattern))
        )

    return query.order_by(VehicleEntry.entry_time.desc()).all()


@router.post("", response_model=VehicleEntryOut)
def log_vehicle_entry(
    vehicle_in: VehicleEntryCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    code = generate_vehicle_code()
    while db.query(VehicleEntry).filter(VehicleEntry.pass_code == code).first():
        code = generate_vehicle_code()

    new_vehicle = VehicleEntry(
        pass_code=code,
        vehicle_number=vehicle_in.vehicle_number.upper(),
        vehicle_type=vehicle_in.vehicle_type,
        driver_name=vehicle_in.driver_name,
        driver_phone=vehicle_in.driver_phone,
        owner_type=vehicle_in.owner_type,
        visitor_id=vehicle_in.visitor_id,
        employee_id=vehicle_in.employee_id,
        parking_slot=vehicle_in.parking_slot,
        purpose=vehicle_in.purpose,
        notes=vehicle_in.notes,
        entry_time=datetime.utcnow(),
        status="inside"
    )
    db.add(new_vehicle)
    db.commit()
    db.refresh(new_vehicle)

    audit = AuditLog(
        user_email=current_email,
        action="VEHICLE_ENTRY",
        entity_type="VehicleEntry",
        entity_id=code,
        details=f"Vehicle {vehicle_in.vehicle_number} ({vehicle_in.vehicle_type}) logged entry. Driver: {vehicle_in.driver_name}."
    )
    db.add(audit)
    db.commit()

    return new_vehicle


@router.put("/{vehicle_id}/exit")
def log_vehicle_exit(
    vehicle_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    vehicle = db.query(VehicleEntry).filter(VehicleEntry.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle entry not found")
    if vehicle.status == "checked_out":
        raise HTTPException(status_code=400, detail="Vehicle has already exited")

    vehicle.status = "checked_out"
    vehicle.exit_time = datetime.utcnow()
    db.commit()

    audit = AuditLog(
        user_email=current_email,
        action="VEHICLE_EXIT",
        entity_type="VehicleEntry",
        entity_id=vehicle.pass_code,
        details=f"Vehicle {vehicle.vehicle_number} logged exit. Parking slot {vehicle.parking_slot or 'N/A'} cleared."
    )
    db.add(audit)
    db.commit()

    return {"message": "Vehicle exit recorded", "pass_code": vehicle.pass_code, "vehicle_number": vehicle.vehicle_number}


@router.get("/{vehicle_id}/qr")
def get_vehicle_qr(
    vehicle_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    vehicle = db.query(VehicleEntry).filter(VehicleEntry.id == vehicle_id).first()
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle entry not found")

    qr_data = f"SECUREGATE:VEHICLE:{vehicle.pass_code}"
    qr_base64 = generate_qr_code_base64(qr_data)
    return {
        "pass_code": vehicle.pass_code,
        "qr_code": qr_base64,
        "raw_string": qr_data,
        "vehicle_number": vehicle.vehicle_number
    }
