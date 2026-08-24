from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
import random

from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.material_pass import MaterialPass
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.material_pass import MaterialPassCreate, MaterialPassOut

router = APIRouter(prefix="/material-passes", tags=["Material Passes"])

def generate_material_pass_code() -> str:
    today_str = datetime.utcnow().strftime("%Y%m%d")
    rand_num = random.randint(100, 999)
    return f"MAT-{today_str}-{rand_num}"

@router.get("", response_model=List[MaterialPassOut])
def list_material_passes(
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(MaterialPass)
    if status and status != "all":
        query = query.filter(MaterialPass.status == status)
    return query.order_by(MaterialPass.created_at.desc()).all()

@router.post("", response_model=MaterialPassOut)
def request_material_pass(
    pass_in: MaterialPassCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    user = db.query(User).filter(User.email == current_email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    code = generate_material_pass_code()
    while db.query(MaterialPass).filter(MaterialPass.pass_code == code).first():
        code = generate_material_pass_code()

    new_pass = MaterialPass(
        pass_code=code,
        requested_by_id=user.id,
        is_returnable=pass_in.is_returnable,
        items_description=pass_in.items_description,
        quantity_details=pass_in.quantity_details,
        serial_numbers=pass_in.serial_numbers,
        destination=pass_in.destination,
        carrier_person_name=pass_in.carrier_person_name,
        carrier_vehicle_no=pass_in.carrier_vehicle_no,
        expected_return_date=pass_in.expected_return_date,
        status="pending"
    )
    db.add(new_pass)
    db.commit()
    db.refresh(new_pass)

    audit = AuditLog(
        user_email=current_email,
        action="MATERIAL_PASS_REQUEST",
        entity_type="MaterialPass",
        entity_id=code,
        details=f"Material pass {code} requested by {user.full_name}."
    )
    db.add(audit)
    db.commit()

    return new_pass

@router.put("/{pass_id}/approve")
def approve_material_pass(
    pass_id: int,
    comments: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    approver = db.query(User).filter(User.email == current_email).first()
    mp = db.query(MaterialPass).filter(MaterialPass.id == pass_id).first()
    if not mp:
        raise HTTPException(status_code=404, detail="Material pass not found")

    mp.status = "approved"
    mp.approved_by_id = approver.id if approver else None
    mp.approval_comments = comments
    db.commit()

    audit = AuditLog(
        user_email=current_email,
        action="MATERIAL_PASS_APPROVE",
        entity_type="MaterialPass",
        entity_id=mp.pass_code,
        details=f"Material pass {mp.pass_code} approved."
    )
    db.add(audit)
    db.commit()

    return {"message": "Material pass approved", "pass_code": mp.pass_code}

@router.put("/{pass_id}/reject")
def reject_material_pass(
    pass_id: int,
    comments: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    approver = db.query(User).filter(User.email == current_email).first()
    mp = db.query(MaterialPass).filter(MaterialPass.id == pass_id).first()
    if not mp:
        raise HTTPException(status_code=404, detail="Material pass not found")

    mp.status = "rejected"
    mp.approved_by_id = approver.id if approver else None
    mp.approval_comments = comments
    db.commit()

    audit = AuditLog(
        user_email=current_email,
        action="MATERIAL_PASS_REJECT",
        entity_type="MaterialPass",
        entity_id=mp.pass_code,
        details=f"Material pass {mp.pass_code} rejected."
    )
    db.add(audit)
    db.commit()

    return {"message": "Material pass rejected", "pass_code": mp.pass_code}
