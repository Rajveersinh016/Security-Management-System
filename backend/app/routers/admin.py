from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional

from app.core.database import get_db
from app.core.security import get_current_user_email, get_password_hash
from app.models.user import User
from app.models.department import Department
from app.models.audit_log import AuditLog
from app.schemas.user import UserCreate, UserUpdate, UserOut, DepartmentCreate, DepartmentOut

router = APIRouter(prefix="/admin", tags=["Admin"])


def require_admin(current_email: str, db: Session):
    """Helper that raises 403 if caller is not admin."""
    user = db.query(User).filter(User.email == current_email).first()
    if not user or user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# ─── USERS ─────────────────────────────────────────────────────────────────────

@router.get("/users", response_model=List[UserOut])
def list_users(
    search: Optional[str] = None,
    role: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)
    query = db.query(User)
    if role and role != "all":
        query = query.filter(User.role == role)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (User.full_name.ilike(pattern)) | (User.email.ilike(pattern))
        )
    return query.order_by(User.created_at.desc()).all()


@router.post("/users", response_model=UserOut)
def create_user(
    user_in: UserCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    if db.query(User).filter(User.email == user_in.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    new_user = User(
        email=user_in.email,
        hashed_password=get_password_hash(user_in.password),
        full_name=user_in.full_name,
        role=user_in.role,
        department_id=user_in.department_id,
        phone_number=user_in.phone_number,
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    db.add(AuditLog(
        user_email=current_email,
        action="USER_CREATED",
        entity_type="User",
        entity_id=str(new_user.id),
        details=f"New user {new_user.full_name} ({new_user.email}) created with role {new_user.role}."
    ))
    db.commit()

    return new_user


@router.put("/users/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    user_in: UserUpdate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user_in.full_name is not None:
        user.full_name = user_in.full_name
    if user_in.role is not None:
        user.role = user_in.role
    if user_in.department_id is not None:
        user.department_id = user_in.department_id
    if user_in.phone_number is not None:
        user.phone_number = user_in.phone_number
    if user_in.is_active is not None:
        user.is_active = user_in.is_active
    if user_in.password:
        user.hashed_password = get_password_hash(user_in.password)

    db.commit()
    db.refresh(user)

    db.add(AuditLog(
        user_email=current_email,
        action="USER_UPDATED",
        entity_type="User",
        entity_id=str(user.id),
        details=f"User {user.full_name} ({user.email}) updated by admin."
    ))
    db.commit()

    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Soft delete - deactivate instead
    user.is_active = False
    db.commit()

    db.add(AuditLog(
        user_email=current_email,
        action="USER_DEACTIVATED",
        entity_type="User",
        entity_id=str(user.id),
        details=f"User {user.full_name} ({user.email}) deactivated by admin."
    ))
    db.commit()

    return {"message": f"User {user.full_name} deactivated successfully"}


# ─── DEPARTMENTS ───────────────────────────────────────────────────────────────

@router.get("/departments", response_model=List[DepartmentOut])
def list_departments(
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    # All authenticated users can list departments (needed for form dropdowns)
    return db.query(Department).order_by(Department.name).all()


@router.post("/departments", response_model=DepartmentOut)
def create_department(
    dept_in: DepartmentCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    if db.query(Department).filter(Department.name == dept_in.name).first():
        raise HTTPException(status_code=400, detail="Department name already exists")

    new_dept = Department(name=dept_in.name, description=dept_in.description)
    db.add(new_dept)
    db.commit()
    db.refresh(new_dept)

    db.add(AuditLog(
        user_email=current_email,
        action="DEPARTMENT_CREATED",
        entity_type="Department",
        entity_id=str(new_dept.id),
        details=f"Department '{new_dept.name}' created."
    ))
    db.commit()

    return new_dept


@router.put("/departments/{dept_id}", response_model=DepartmentOut)
def update_department(
    dept_id: int,
    dept_in: DepartmentCreate,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    dept.name = dept_in.name
    dept.description = dept_in.description
    db.commit()
    db.refresh(dept)

    return dept


@router.delete("/departments/{dept_id}")
def delete_department(
    dept_id: int,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    # Check if any users belong to it
    users_count = db.query(User).filter(User.department_id == dept_id).count()
    if users_count > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete department with {users_count} assigned users. Reassign first.")

    db.delete(dept)
    db.commit()

    return {"message": f"Department '{dept.name}' deleted"}


# ─── AUDIT LOGS ────────────────────────────────────────────────────────────────

@router.get("/audit-logs")
def list_audit_logs(
    limit: int = 50,
    search: Optional[str] = None,
    action: Optional[str] = None,
    db: Session = Depends(get_db),
    current_email: str = Depends(get_current_user_email)
):
    require_admin(current_email, db)

    query = db.query(AuditLog)
    if action and action != "all":
        query = query.filter(AuditLog.action == action)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            (AuditLog.user_email.ilike(pattern)) |
            (AuditLog.action.ilike(pattern)) |
            (AuditLog.details.ilike(pattern))
        )

    logs = query.order_by(AuditLog.created_at.desc()).limit(limit).all()
    return [
        {
            "id": l.id,
            "user_email": l.user_email,
            "action": l.action,
            "entity_type": l.entity_type,
            "entity_id": l.entity_id,
            "details": l.details,
            "ip_address": l.ip_address,
            "created_at": l.created_at.isoformat() if l.created_at else None
        }
        for l in logs
    ]
