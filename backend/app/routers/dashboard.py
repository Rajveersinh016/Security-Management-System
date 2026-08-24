from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from datetime import datetime, date, timedelta
from app.core.database import get_db
from app.core.security import get_current_user_email
from app.models.visitor import Visitor
from app.models.employee_pass import EmployeePass
from app.models.vehicle_entry import VehicleEntry
from app.models.user import User
from app.models.audit_log import AuditLog

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/stats")
def get_dashboard_stats(current_email: str = Depends(get_current_user_email), db: Session = Depends(get_db)):
    today_start = datetime.combine(date.today(), datetime.min.time())
    
    visitors_today = db.query(Visitor).filter(Visitor.check_in_time >= today_start).count()
    visitors_inside = db.query(Visitor).filter(Visitor.status == "checked_in").count()
    
    pending_employee_passes = db.query(EmployeePass).filter(EmployeePass.status == "pending").count()
    
    vehicles_inside = db.query(VehicleEntry).filter(VehicleEntry.status == "inside").count()
    total_users = db.query(User).filter(User.is_active == True).count()

    recent_activities = db.query(AuditLog).order_by(AuditLog.created_at.desc()).limit(8).all()
    
    recent_act_list = [
        {
            "id": act.id,
            "user_email": act.user_email,
            "action": act.action,
            "details": act.details,
            "time": act.created_at.strftime("%I:%M %p, %b %d") if act.created_at else ""
        }
        for act in recent_activities
    ]

    # Simple 7-day visitor trend data
    weekly_trends = []
    for i in range(6, -1, -1):
        day_date = date.today() - timedelta(days=i)
        day_start = datetime.combine(day_date, datetime.min.time())
        day_end = datetime.combine(day_date, datetime.max.time())
        count = db.query(Visitor).filter(Visitor.check_in_time >= day_start, Visitor.check_in_time <= day_end).count()
        weekly_trends.append({
            "day": day_date.strftime("%a"),
            "visitors": count
        })

    return {
        "visitors_today": visitors_today,
        "visitors_inside": visitors_inside,
        "pending_employee_passes": pending_employee_passes,
        "vehicles_inside": vehicles_inside,
        "total_users": total_users,
        "recent_activities": recent_act_list,
        "weekly_trends": weekly_trends
    }
