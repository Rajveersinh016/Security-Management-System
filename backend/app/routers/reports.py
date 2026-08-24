from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session
from datetime import datetime, date
from typing import Optional

from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.visitor import Visitor
from app.models.employee_pass import EmployeePass
from app.models.material_pass import MaterialPass
from app.models.vehicle_entry import VehicleEntry
from app.models.user import User
from app.utils.pdf_export import generate_visitor_pass_pdf
from app.utils.excel_export import generate_excel_report

router = APIRouter(prefix="/reports", tags=["Reports"])


# ─── VISITOR REPORTS ───────────────────────────────────────────────────────────

@router.get("/visitors/excel")
def export_visitors_excel(
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(Visitor)
    if status and status != "all":
        query = query.filter(Visitor.status == status)
    if date_from:
        query = query.filter(Visitor.check_in_time >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(Visitor.check_in_time <= datetime.fromisoformat(date_to))

    visitors = query.order_by(Visitor.check_in_time.desc()).all()

    headers = ["Pass Code", "Name", "Company", "Phone", "Purpose", "Host", "Status", "Check-In Time", "Check-Out Time"]
    rows = [
        [
            v.visitor_code,
            v.full_name,
            v.company_name or "N/A",
            v.phone_number or "N/A",
            v.purpose,
            v.host_name or "N/A",
            v.status.replace("_", " ").title(),
            v.check_in_time.strftime("%Y-%m-%d %H:%M") if v.check_in_time else "",
            v.check_out_time.strftime("%Y-%m-%d %H:%M") if v.check_out_time else "Still Inside"
        ]
        for v in visitors
    ]

    excel_bytes = generate_excel_report("Visitor Log", headers, rows)
    filename = f"securegate_visitors_{date.today().isoformat()}.xlsx"
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


@router.get("/visitors/pdf")
def export_visitor_pass_pdf(
    visitor_code: str,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    visitor = db.query(Visitor).filter(Visitor.visitor_code == visitor_code).first()
    if not visitor:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Visitor not found")

    visitor_data = {
        "visitor_code": visitor.visitor_code,
        "full_name": visitor.full_name,
        "phone_number": visitor.phone_number,
        "company_name": visitor.company_name,
        "host_name": visitor.host_name,
        "purpose": visitor.purpose,
        "check_in_time": visitor.check_in_time.strftime("%Y-%m-%d %H:%M") if visitor.check_in_time else "",
        "status": visitor.status
    }

    pdf_bytes = generate_visitor_pass_pdf(visitor_data)
    filename = f"visitor_pass_{visitor.visitor_code}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


# ─── EMPLOYEE PASS REPORTS ─────────────────────────────────────────────────────

@router.get("/employee-passes/excel")
def export_employee_passes_excel(
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(EmployeePass)
    if status and status != "all":
        query = query.filter(EmployeePass.status == status)
    if date_from:
        query = query.filter(EmployeePass.created_at >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(EmployeePass.created_at <= datetime.fromisoformat(date_to))

    passes = query.order_by(EmployeePass.created_at.desc()).all()

    headers = ["Pass Code", "Employee", "Pass Type", "Reason", "Status", "Expected Exit", "Expected Return", "Actual Exit", "Actual Return", "Comments"]
    rows = []
    for p in passes:
        user = db.query(User).filter(User.id == p.user_id).first()
        rows.append([
            p.pass_code,
            user.full_name if user else "Unknown",
            p.pass_type.title(),
            p.reason,
            p.status.title(),
            p.expected_exit_time.strftime("%Y-%m-%d %H:%M") if p.expected_exit_time else "",
            p.expected_return_time.strftime("%Y-%m-%d %H:%M") if p.expected_return_time else "",
            p.actual_exit_time.strftime("%Y-%m-%d %H:%M") if p.actual_exit_time else "",
            p.actual_return_time.strftime("%Y-%m-%d %H:%M") if p.actual_return_time else "",
            p.approval_comments or ""
        ])

    excel_bytes = generate_excel_report("Employee Exit Passes", headers, rows)
    filename = f"securegate_employee_passes_{date.today().isoformat()}.xlsx"
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


# ─── MATERIAL PASS REPORTS ─────────────────────────────────────────────────────

@router.get("/material-passes/excel")
def export_material_passes_excel(
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(MaterialPass)
    if status and status != "all":
        query = query.filter(MaterialPass.status == status)
    if date_from:
        query = query.filter(MaterialPass.created_at >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(MaterialPass.created_at <= datetime.fromisoformat(date_to))

    passes = query.order_by(MaterialPass.created_at.desc()).all()

    headers = ["Pass Code", "Requester", "Items", "Quantity", "Serial Numbers", "Destination", "Carrier", "Vehicle No.", "Returnable", "Status", "Out Time", "Return Time"]
    rows = []
    for p in passes:
        requester = db.query(User).filter(User.id == p.requested_by_id).first()
        rows.append([
            p.pass_code,
            requester.full_name if requester else "Unknown",
            p.items_description,
            p.quantity_details,
            p.serial_numbers or "N/A",
            p.destination,
            p.carrier_person_name,
            p.carrier_vehicle_no or "N/A",
            "Yes" if p.is_returnable else "No",
            p.status.title(),
            p.actual_out_time.strftime("%Y-%m-%d %H:%M") if p.actual_out_time else "",
            p.actual_return_time.strftime("%Y-%m-%d %H:%M") if p.actual_return_time else ""
        ])

    excel_bytes = generate_excel_report("Material Passes", headers, rows)
    filename = f"securegate_material_passes_{date.today().isoformat()}.xlsx"
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


# ─── VEHICLE REPORTS ───────────────────────────────────────────────────────────

@router.get("/vehicles/excel")
def export_vehicles_excel(
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    query = db.query(VehicleEntry)
    if status and status != "all":
        query = query.filter(VehicleEntry.status == status)
    if date_from:
        query = query.filter(VehicleEntry.entry_time >= datetime.fromisoformat(date_from))
    if date_to:
        query = query.filter(VehicleEntry.entry_time <= datetime.fromisoformat(date_to))

    vehicles = query.order_by(VehicleEntry.entry_time.desc()).all()

    headers = ["Pass Code", "Vehicle No.", "Type", "Driver", "Phone", "Owner Type", "Parking Slot", "Purpose", "Status", "Entry Time", "Exit Time"]
    rows = [
        [
            v.pass_code,
            v.vehicle_number,
            v.vehicle_type,
            v.driver_name,
            v.driver_phone or "N/A",
            v.owner_type.title(),
            v.parking_slot or "N/A",
            v.purpose or "N/A",
            v.status.replace("_", " ").title(),
            v.entry_time.strftime("%Y-%m-%d %H:%M") if v.entry_time else "",
            v.exit_time.strftime("%Y-%m-%d %H:%M") if v.exit_time else "Still Inside"
        ]
        for v in vehicles
    ]

    excel_bytes = generate_excel_report("Vehicle Log", headers, rows)
    filename = f"securegate_vehicles_{date.today().isoformat()}.xlsx"
    return Response(
        content=excel_bytes,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'}
    )


# ─── SUMMARY STATS ─────────────────────────────────────────────────────────────

@router.get("/summary")
def get_reports_summary(
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    today_start = datetime.combine(date.today(), datetime.min.time())

    return {
        "total_visitors": db.query(Visitor).count(),
        "visitors_today": db.query(Visitor).filter(Visitor.check_in_time >= today_start).count(),
        "total_employee_passes": db.query(EmployeePass).count(),
        "pending_employee_passes": db.query(EmployeePass).filter(EmployeePass.status == "pending").count(),
        "total_material_passes": db.query(MaterialPass).count(),
        "material_out": db.query(MaterialPass).filter(MaterialPass.status == "out").count(),
        "total_vehicles": db.query(VehicleEntry).count(),
        "vehicles_inside": db.query(VehicleEntry).filter(VehicleEntry.status == "inside").count(),
    }
