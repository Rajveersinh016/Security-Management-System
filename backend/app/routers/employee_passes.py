from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
import random

from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.employee_pass import EmployeePass
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.employee_pass import EmployeePassCreate, EmployeePassApproval, EmployeePassOut
from app.utils.qr_code import generate_qr_code_base64

router = APIRouter(prefix="/employee-passes", tags=["Employee Passes"])


def generate_pass_code() -> str:
    today_str = datetime.utcnow().strftime("%Y%m%d")
    rand_num = random.randint(100, 999)
    return f"EMP-{today_str}-{rand_num}"


@router.get("", response_model=List[EmployeePassOut])
def list_employee_passes(
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    current_user = db.query(User).filter(User.email == current_email).first()
    query = db.query(EmployeePass)

    # Employees can only see their own passes; managers/admin/hr/guard can see all
    if current_user and current_user.role == "employee":
        query = query.filter(EmployeePass.user_id == current_user.id)

    if status and status != "all":
        query = query.filter(EmployeePass.status == status)

    if search:
        pattern = f"%{search}%"
        query = query.join(User, EmployeePass.user_id == User.id).filter(
            (User.full_name.ilike(pattern)) | (EmployeePass.pass_code.ilike(pattern)) | (EmployeePass.reason.ilike(pattern))
        )

    passes = query.order_by(EmployeePass.created_at.desc()).all()

    result = []
    for p in passes:
        user = db.query(User).filter(User.id == p.user_id).first()
        item = EmployeePassOut(
            id=p.id,
            pass_code=p.pass_code,
            user_id=p.user_id,
            user_name=user.full_name if user else None,
            pass_type=p.pass_type,
            reason=p.reason,
            expected_exit_time=p.expected_exit_time,
            expected_return_time=p.expected_return_time,
            actual_exit_time=p.actual_exit_time,
            actual_return_time=p.actual_return_time,
            status=p.status,
            approved_by_id=p.approved_by_id,
            approval_comments=p.approval_comments,
            created_at=p.created_at
        )
        result.append(item)
    return result


@router.post("", response_model=EmployeePassOut)
def request_employee_pass(
    pass_in: EmployeePassCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    current_user = db.query(User).filter(User.email == current_email).first()
    if not current_user:
        raise HTTPException(status_code=404, detail="User not found")

    code = generate_pass_code()
    while db.query(EmployeePass).filter(EmployeePass.pass_code == code).first():
        code = generate_pass_code()

    new_pass = EmployeePass(
        pass_code=code,
        user_id=current_user.id,
        pass_type=pass_in.pass_type,
        reason=pass_in.reason,
        expected_exit_time=pass_in.expected_exit_time,
        expected_return_time=pass_in.expected_return_time,
        status="pending"
    )
    db.add(new_pass)
    db.commit()
    db.refresh(new_pass)

    audit = AuditLog(
        user_email=current_email,
        action="EMPLOYEE_PASS_REQUEST",
        entity_type="EmployeePass",
        entity_id=code,
        details=f"Employee pass {code} requested by {current_user.full_name} - {pass_in.reason}"
    )
    db.add(audit)
    db.commit()

    return EmployeePassOut(
        id=new_pass.id,
        pass_code=new_pass.pass_code,
        user_id=new_pass.user_id,
        user_name=current_user.full_name,
        pass_type=new_pass.pass_type,
        reason=new_pass.reason,
        expected_exit_time=new_pass.expected_exit_time,
        expected_return_time=new_pass.expected_return_time,
        actual_exit_time=new_pass.actual_exit_time,
        actual_return_time=new_pass.actual_return_time,
        status=new_pass.status,
        approved_by_id=new_pass.approved_by_id,
        approval_comments=new_pass.approval_comments,
        created_at=new_pass.created_at
    )


@router.put("/{pass_id}/approve")
def approve_or_reject_pass(
    pass_id: int,
    approval: EmployeePassApproval,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    current_user = db.query(User).filter(User.email == current_email).first()
    if not current_user or current_user.role not in ("admin", "manager", "hr"):
        raise HTTPException(status_code=403, detail="Insufficient permissions to approve passes")

    emp_pass = db.query(EmployeePass).filter(EmployeePass.id == pass_id).first()
    if not emp_pass:
        raise HTTPException(status_code=404, detail="Employee pass not found")

    if emp_pass.status != "pending":
        raise HTTPException(status_code=400, detail=f"Pass is already {emp_pass.status}")

    emp_pass.status = approval.status  # approved or rejected
    emp_pass.approved_by_id = current_user.id
    emp_pass.approval_comments = approval.comments
    db.commit()

    audit = AuditLog(
        user_email=current_email,
        action=f"EMPLOYEE_PASS_{approval.status.upper()}",
        entity_type="EmployeePass",
        entity_id=emp_pass.pass_code,
        details=f"Pass {emp_pass.pass_code} {approval.status} by {current_user.full_name}. Comments: {approval.comments or 'N/A'}"
    )
    db.add(audit)
    db.commit()

    return {"message": f"Pass {approval.status}", "pass_code": emp_pass.pass_code}


@router.put("/{pass_id}/exit")
def mark_employee_exit(
    pass_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    emp_pass = db.query(EmployeePass).filter(EmployeePass.id == pass_id).first()
    if not emp_pass:
        raise HTTPException(status_code=404, detail="Employee pass not found")
    if emp_pass.status != "approved":
        raise HTTPException(status_code=400, detail="Pass must be approved before exit")

    emp_pass.status = "out"
    emp_pass.actual_exit_time = datetime.utcnow()
    db.commit()

    audit = AuditLog(
        user_email=current_email,
        action="EMPLOYEE_EXIT",
        entity_type="EmployeePass",
        entity_id=emp_pass.pass_code,
        details=f"Employee with pass {emp_pass.pass_code} exited the premises."
    )
    db.add(audit)
    db.commit()

    return {"message": "Employee exit recorded", "pass_code": emp_pass.pass_code}


@router.put("/{pass_id}/return")
def mark_employee_return(
    pass_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    emp_pass = db.query(EmployeePass).filter(EmployeePass.id == pass_id).first()
    if not emp_pass:
        raise HTTPException(status_code=404, detail="Employee pass not found")
    if emp_pass.status != "out":
        raise HTTPException(status_code=400, detail="Employee is not marked as out")

    emp_pass.status = "returned"
    emp_pass.actual_return_time = datetime.utcnow()
    db.commit()

    audit = AuditLog(
        user_email=current_email,
        action="EMPLOYEE_RETURN",
        entity_type="EmployeePass",
        entity_id=emp_pass.pass_code,
        details=f"Employee with pass {emp_pass.pass_code} returned to premises."
    )
    db.add(audit)
    db.commit()

    return {"message": "Employee return recorded", "pass_code": emp_pass.pass_code}


@router.get("/{pass_id}/qr")
def get_employee_pass_qr(
    pass_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    emp_pass = db.query(EmployeePass).filter(EmployeePass.id == pass_id).first()
    if not emp_pass:
        raise HTTPException(status_code=404, detail="Employee pass not found")

    qr_data = f"SECUREGATE:EMPLOYEE:{emp_pass.pass_code}"
    qr_base64 = generate_qr_code_base64(qr_data)
    return {
        "pass_code": emp_pass.pass_code,
        "qr_code": qr_base64,
        "raw_string": qr_data
    }
