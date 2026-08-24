from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.visitor import Visitor
from app.models.employee_pass import EmployeePass
from app.models.vehicle_entry import VehicleEntry
from app.models.user import User
from app.models.audit_log import AuditLog

router = APIRouter(prefix="/qr", tags=["QR Verification"])


@router.get("/verify/{code}")
def verify_qr_code(
    code: str,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    """
    Universal QR code verifier.
    Accepts raw pass codes like:
      - VIS-20260730-101
      - EMP-20260730-001
      - VEH-20260730-001
    Also supports SECUREGATE:<TYPE>:<CODE> format scanned from QR images.
    """
    # Strip SECUREGATE prefix if scanning from QR image
    raw_code = code.strip()
    if raw_code.upper().startswith("SECUREGATE:"):
        parts = raw_code.split(":")
        if len(parts) >= 3:
            raw_code = parts[2]

    raw_code_upper = raw_code.upper()

    # ---- VISITOR ----
    if raw_code_upper.startswith("VIS-"):
        visitor = db.query(Visitor).filter(Visitor.visitor_code == raw_code_upper).first()
        if not visitor:
            raise HTTPException(status_code=404, detail=f"Visitor pass '{raw_code}' not found")

        host_user = db.query(User).filter(User.id == visitor.host_user_id).first() if visitor.host_user_id else None

        return {
            "pass_type": "visitor",
            "pass_code": visitor.visitor_code,
            "status": visitor.status,
            "subject": {
                "id": visitor.id,
                "name": visitor.full_name,
                "company": visitor.company_name,
                "phone": visitor.phone_number,
                "purpose": visitor.purpose,
                "host": host_user.full_name if host_user else visitor.host_name,
                "badge": visitor.badge_number,
                "check_in_time": visitor.check_in_time.isoformat() if visitor.check_in_time else None,
                "check_out_time": visitor.check_out_time.isoformat() if visitor.check_out_time else None,
                "expected_exit_time": visitor.expected_exit_time.isoformat() if visitor.expected_exit_time else None,
            },
            "actions": _visitor_actions(visitor.status)
        }

    # ---- EMPLOYEE PASS ----
    elif raw_code_upper.startswith("EMP-"):
        emp_pass = db.query(EmployeePass).filter(EmployeePass.pass_code == raw_code_upper).first()
        if not emp_pass:
            raise HTTPException(status_code=404, detail=f"Employee pass '{raw_code}' not found")

        user = db.query(User).filter(User.id == emp_pass.user_id).first()
        approver = db.query(User).filter(User.id == emp_pass.approved_by_id).first() if emp_pass.approved_by_id else None

        return {
            "pass_type": "employee",
            "pass_code": emp_pass.pass_code,
            "status": emp_pass.status,
            "subject": {
                "id": emp_pass.id,
                "employee_name": user.full_name if user else "Unknown",
                "employee_email": user.email if user else None,
                "pass_type": emp_pass.pass_type,
                "reason": emp_pass.reason,
                "expected_exit_time": emp_pass.expected_exit_time.isoformat() if emp_pass.expected_exit_time else None,
                "expected_return_time": emp_pass.expected_return_time.isoformat() if emp_pass.expected_return_time else None,
                "actual_exit_time": emp_pass.actual_exit_time.isoformat() if emp_pass.actual_exit_time else None,
                "actual_return_time": emp_pass.actual_return_time.isoformat() if emp_pass.actual_return_time else None,
                "approved_by": approver.full_name if approver else None,
                "approval_comments": emp_pass.approval_comments,
            },
            "actions": _employee_pass_actions(emp_pass.status)
        }

    # ---- VEHICLE ----
    elif raw_code_upper.startswith("VEH-"):
        vehicle = db.query(VehicleEntry).filter(VehicleEntry.pass_code == raw_code_upper).first()
        if not vehicle:
            raise HTTPException(status_code=404, detail=f"Vehicle pass '{raw_code}' not found")

        return {
            "pass_type": "vehicle",
            "pass_code": vehicle.pass_code,
            "status": vehicle.status,
            "subject": {
                "id": vehicle.id,
                "vehicle_number": vehicle.vehicle_number,
                "vehicle_type": vehicle.vehicle_type,
                "driver": vehicle.driver_name,
                "driver_phone": vehicle.driver_phone,
                "owner_type": vehicle.owner_type,
                "parking_slot": vehicle.parking_slot,
                "purpose": vehicle.purpose,
                "entry_time": vehicle.entry_time.isoformat() if vehicle.entry_time else None,
                "exit_time": vehicle.exit_time.isoformat() if vehicle.exit_time else None,
            },
            "actions": _vehicle_actions(vehicle.status)
        }

    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unrecognized pass code format: '{raw_code}'. Expected VIS-, EMP-, or VEH- prefix."
        )


def _visitor_actions(status: str) -> list:
    if status == "checked_in":
        return [{"label": "Check Out Visitor", "action": "checkout", "style": "danger"}]
    elif status == "expected":
        return [{"label": "Check In Visitor", "action": "checkin", "style": "success"}]
    return []


def _employee_pass_actions(status: str) -> list:
    if status == "approved":
        return [{"label": "Record Exit", "action": "exit", "style": "warning"}]
    elif status == "out":
        return [{"label": "Record Return", "action": "return", "style": "success"}]
    elif status == "pending":
        return [
            {"label": "Approve", "action": "approve", "style": "success"},
            {"label": "Reject", "action": "reject", "style": "danger"}
        ]
    return []


def _vehicle_actions(status: str) -> list:
    if status == "inside":
        return [{"label": "Log Vehicle Exit", "action": "exit", "style": "danger"}]
    return []
