from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models.department import Department
from app.models.user import User
from app.models.visitor import Visitor
from app.models.employee_pass import EmployeePass
from app.models.vehicle_entry import VehicleEntry
from app.models.audit_log import AuditLog
from app.core.security import get_password_hash

def seed_database(db: Session):
    # 1. Departments
    dept_names = [
        ("IT & Technology", "Software Development & Infrastructure"),
        ("Human Resources", "People Operations & Hiring"),
        ("Finance & Accounts", "Billing, Payroll & Accounting"),
        ("Operations", "Facilities & Plant Management"),
        ("Administration", "Executive & Office Support"),
        ("Security", "Gate Security & Vigilance"),
    ]
    
    depts = {}
    for name, desc in dept_names:
        existing = db.query(Department).filter(Department.name == name).first()
        if not existing:
            dept = Department(name=name, description=desc)
            db.add(dept)
            db.commit()
            db.refresh(dept)
            depts[name] = dept
        else:
            depts[name] = existing

    # 2. Users
    users_data = [
        {
            "email": "admin@securegate.com",
            "password": "admin123",
            "full_name": "System Administrator",
            "role": "admin",
            "department_id": depts["IT & Technology"].id,
            "phone_number": "+1 (555) 019-2831"
        },
        {
            "email": "guard@securegate.com",
            "password": "guard123",
            "full_name": "John Security Guard",
            "role": "guard",
            "department_id": depts["Security"].id,
            "phone_number": "+1 (555) 019-9988"
        },
        {
            "email": "reception@securegate.com",
            "password": "reception123",
            "full_name": "Sarah Receptionist",
            "role": "receptionist",
            "department_id": depts["Administration"].id,
            "phone_number": "+1 (555) 019-4455"
        },
        {
            "email": "manager@securegate.com",
            "password": "manager123",
            "full_name": "Robert Manager",
            "role": "manager",
            "department_id": depts["Operations"].id,
            "phone_number": "+1 (555) 019-3322"
        },
        {
            "email": "employee@securegate.com",
            "password": "employee123",
            "full_name": "Alice Cooper",
            "role": "employee",
            "department_id": depts["IT & Technology"].id,
            "phone_number": "+1 (555) 019-7711"
        },
        {
            "email": "hr@securegate.com",
            "password": "hr123",
            "full_name": "Emily Watson",
            "role": "hr",
            "department_id": depts["Human Resources"].id,
            "phone_number": "+1 (555) 019-8822"
        }
    ]

    created_users = {}
    for ud in users_data:
        existing = db.query(User).filter(User.email == ud["email"]).first()
        if not existing:
            u = User(
                email=ud["email"],
                hashed_password=get_password_hash(ud["password"]),
                full_name=ud["full_name"],
                role=ud["role"],
                department_id=ud["department_id"],
                phone_number=ud["phone_number"],
                is_active=True
            )
            db.add(u)
            db.commit()
            db.refresh(u)
            created_users[ud["role"]] = u
        else:
            created_users[ud["role"]] = existing

    # 3. Seed Visitors if empty
    if db.query(Visitor).count() == 0:
        sample_visitors = [
            {
                "visitor_code": "VIS-20260730-101",
                "full_name": "David Miller",
                "phone_number": "+1 (555) 321-7788",
                "email": "david.miller@acmecorp.com",
                "company_name": "Acme Solutions",
                "gov_id_type": "Passport",
                "gov_id_number": "A98765432",
                "purpose": "Vendor Business Meeting & Cloud Security Review",
                "host_user_id": created_users["employee"].id,
                "host_name": created_users["employee"].full_name,
                "department_id": depts["IT & Technology"].id,
                "badge_number": "BADGE-101",
                "status": "checked_in",
                "check_in_time": datetime.utcnow() - timedelta(hours=2),
                "expected_exit_time": datetime.utcnow() + timedelta(hours=3),
                "notes": "Escort needed to 3rd floor server room"
            },
            {
                "visitor_code": "VIS-20260730-102",
                "full_name": "Jessica Alba",
                "phone_number": "+1 (555) 888-2345",
                "email": "jessica@creativemind.org",
                "company_name": "Creative Minds Design",
                "gov_id_type": "Driver License",
                "gov_id_number": "DL-908123",
                "purpose": "UI/UX Client Presentation",
                "host_user_id": created_users["manager"].id,
                "host_name": created_users["manager"].full_name,
                "department_id": depts["Operations"].id,
                "badge_number": "BADGE-102",
                "status": "checked_in",
                "check_in_time": datetime.utcnow() - timedelta(hours=1),
                "expected_exit_time": datetime.utcnow() + timedelta(hours=2),
                "notes": "Car parked in Visitor Slot 04"
            },
            {
                "visitor_code": "VIS-20260729-099",
                "full_name": "Michael Chang",
                "phone_number": "+1 (555) 901-2233",
                "company_name": "Chang Express Courier",
                "purpose": "Document Delivery",
                "host_name": "Reception Desk",
                "badge_number": "BADGE-099",
                "status": "checked_out",
                "check_in_time": datetime.utcnow() - timedelta(days=1, hours=4),
                "check_out_time": datetime.utcnow() - timedelta(days=1, hours=3),
            }
        ]
        for v in sample_visitors:
            db.add(Visitor(**v))
        db.commit()

    # 4. Seed Employee Exit Passes if empty
    if db.query(EmployeePass).count() == 0:
        sample_passes = [
            {
                "pass_code": "EMP-20260730-001",
                "user_id": created_users["employee"].id,
                "pass_type": "official",
                "reason": "Client Site Inspection at Downtown Office",
                "expected_exit_time": datetime.utcnow() + timedelta(hours=1),
                "expected_return_time": datetime.utcnow() + timedelta(hours=4),
                "status": "approved",
                "approved_by_id": created_users["manager"].id,
                "approval_comments": "Approved for official site visit."
            },
            {
                "pass_code": "EMP-20260730-002",
                "user_id": created_users["hr"].id,
                "pass_type": "personal",
                "reason": "Personal Medical Appointment",
                "expected_exit_time": datetime.utcnow() + timedelta(hours=2),
                "expected_return_time": datetime.utcnow() + timedelta(hours=5),
                "status": "pending",
            }
        ]
        for ep in sample_passes:
            db.add(EmployeePass(**ep))
        db.commit()

    # 6. Seed Vehicle Entries if empty
    if db.query(VehicleEntry).count() == 0:
        sample_vehicles = [
            {
                "pass_code": "VEH-20260730-001",
                "vehicle_number": "NY-7890-AB",
                "vehicle_type": "Car",
                "driver_name": "David Miller",
                "driver_phone": "+1 (555) 321-7788",
                "owner_type": "visitor",
                "parking_slot": "Visitor Bay A-12",
                "purpose": "Vendor Meeting",
                "status": "inside"
            },
            {
                "pass_code": "VEH-20260730-002",
                "vehicle_number": "CA-5511-EV",
                "vehicle_type": "EV",
                "driver_name": "Robert Manager",
                "driver_phone": "+1 (555) 019-3322",
                "owner_type": "employee",
                "employee_id": created_users["manager"].id,
                "parking_slot": "Exec Bay E-01",
                "purpose": "Employee Commute",
                "status": "inside"
            }
        ]
        for ve in sample_vehicles:
            db.add(VehicleEntry(**ve))
        db.commit()

    # 7. Audit Log initial entry
    if db.query(AuditLog).count() == 0:
        db.add(AuditLog(
            user_email="admin@securegate.com",
            action="SYSTEM_INIT",
            entity_type="System",
            details="SecureGate system initial seeding completed successfully.",
            ip_address="127.0.0.1"
        ))
        db.commit()
