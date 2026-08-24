from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
import random

from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.visitor import Visitor
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.visitor import VisitorCreate, VisitorOut
from app.utils.qr_code import generate_qr_code_base64

router = APIRouter(prefix="/visitors", tags=["Visitors"])

def generate_visitor_code() -> str:
    today_str = datetime.utcnow().strftime("%Y%m%d")
    rand_num = random.randint(100, 999)
    return f"VIS-{today_str}-{rand_num}"

@router.get("", response_model=List[VisitorOut])
def list_visitors(
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(Visitor)
    if status and status != "all":
        query = query.filter(Visitor.status == status)
    if search:
        search_pattern = f"%{search}%"
        query = query.filter(
            (Visitor.full_name.ilike(search_pattern)) |
            (Visitor.visitor_code.ilike(search_pattern)) |
            (Visitor.phone_number.ilike(search_pattern)) |
            (Visitor.company_name.ilike(search_pattern))
        )
    return query.order_by(Visitor.check_in_time.desc()).all()

@router.post("", response_model=VisitorOut)
def register_visitor(
    visitor_in: VisitorCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    code = generate_visitor_code()
    # Check uniqueness
    while db.query(Visitor).filter(Visitor.visitor_code == code).first():
        code = generate_visitor_code()

    # Determine host name if host_user_id supplied
    host_display = visitor_in.host_name
    if visitor_in.host_user_id:
        host_user = db.query(User).filter(User.id == visitor_in.host_user_id).first()
        if host_user:
            host_display = host_user.full_name

    new_visitor = Visitor(
        visitor_code=code,
        full_name=visitor_in.full_name,
        phone_number=visitor_in.phone_number,
        email=visitor_in.email,
        company_name=visitor_in.company_name,
        gov_id_type=visitor_in.gov_id_type,
        gov_id_number=visitor_in.gov_id_number,
        purpose=visitor_in.purpose,
        host_user_id=visitor_in.host_user_id,
        host_name=host_display,
        department_id=visitor_in.department_id,
        badge_number=f"BADGE-{random.randint(100, 999)}",
        photo_url=visitor_in.photo_url,
        status="checked_in",
        check_in_time=datetime.utcnow(),
        expected_exit_time=visitor_in.expected_exit_time,
        notes=visitor_in.notes,
        carrying_items=visitor_in.carrying_items
    )
    db.add(new_visitor)
    db.commit()
    db.refresh(new_visitor)

    # Log audit
    audit = AuditLog(
        user_email=current_email,
        action="VISITOR_REGISTER",
        entity_type="Visitor",
        entity_id=code,
        details=f"Visitor {new_visitor.full_name} ({code}) registered for host {host_display}."
    )
    db.add(audit)
    db.commit()

    return new_visitor

@router.put("/{visitor_id}/checkout")
def checkout_visitor(
    visitor_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    visitor = db.query(Visitor).filter(Visitor.id == visitor_id).first()
    if not visitor:
        raise HTTPException(status_code=404, detail="Visitor not found")
    
    visitor.status = "checked_out"
    visitor.check_out_time = datetime.utcnow()
    db.commit()

    # Log audit
    audit = AuditLog(
        user_email=current_email,
        action="VISITOR_CHECKOUT",
        entity_type="Visitor",
        entity_id=visitor.visitor_code,
        details=f"Visitor {visitor.full_name} ({visitor.visitor_code}) checked out."
    )
    db.add(audit)
    db.commit()

    return {"message": "Visitor checked out successfully", "visitor_code": visitor.visitor_code}

@router.get("/{visitor_id}/qr")
def get_visitor_qr(
    visitor_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    visitor = db.query(Visitor).filter(Visitor.id == visitor_id).first()
    if not visitor:
        raise HTTPException(status_code=404, detail="Visitor not found")
    
    qr_data = f"SECUREGATE:VISITOR:{visitor.visitor_code}"
    qr_base64 = generate_qr_code_base64(qr_data)
    return {
        "visitor_code": visitor.visitor_code,
        "qr_code": qr_base64,
        "raw_string": qr_data
    }
