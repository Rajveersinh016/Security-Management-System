# Implementation Plan - SecureGate Security Gate Pass Management System

SecureGate is a modern, enterprise-grade, responsive Security Gate Pass Management System built with a **FastAPI (Python)** backend and a **React + TypeScript + Tailwind CSS** frontend. It enables companies to manage visitor entries, employee gate exit requests, material outward movements, vehicle tracking, QR code gate pass verification, printable badges, PDF/Excel reports, and audit logging with Role-Based Access Control (RBAC).

---

## User Review Required

> [!IMPORTANT]
> - **Database Strategy**: The system will default to SQLite out-of-the-box (`securegate.db`) for immediate turnkey zero-configuration setup, while supporting full PostgreSQL deployment via `DATABASE_URL` environment configuration.
> - **Role Hierarchy**: Roles included are `Admin`, `Security Guard`, `Receptionist`, `Manager`, `Employee`, and `HR`.
> - **Initial Demo Credentials**: The database will seed default demo accounts (Admin: `admin@securegate.com` / `admin123`, Security Guard: `guard@securegate.com` / `guard123`, Manager: `manager@securegate.com` / `manager123`, Employee: `employee@securegate.com` / `employee123`) so the system is fully interactive upon first launch.

---

## Open Questions

> [!NOTE]
> None at this stage. All requirements align with production gate pass management workflows.

---

## Proposed Architecture & Directory Structure

```text
Projects/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── config.py           # App settings & JWT configurations
│   │   │   ├── database.py         # SQLAlchemy engine & session maker
│   │   │   └── security.py         # Password hashing & JWT token verification
│   │   ├── models/                 # SQLAlchemy database models
│   │   │   ├── user.py
│   │   │   ├── department.py
│   │   │   ├── visitor.py
│   │   │   ├── employee_pass.py
│   │   │   ├── material_pass.py
│   │   │   ├── vehicle_entry.py
│   │   │   └── audit_log.py
│   │   ├── schemas/                # Pydantic schemas for requests/responses
│   │   │   ├── auth.py
│   │   │   ├── user.py
│   │   │   ├── visitor.py
│   │   │   ├── employee_pass.py
│   │   │   ├── material_pass.py
│   │   │   ├── vehicle.py
│   │   │   └── report.py
│   │   ├── crud/                   # CRUD operations for all entities
│   │   ├── routers/                # FastAPI endpoint handlers
│   │   │   ├── auth.py
│   │   │   ├── dashboard.py
│   │   │   ├── visitors.py
│   │   │   ├── employee_passes.py
│   │   │   ├── material_passes.py
│   │   │   ├── vehicles.py
│   │   │   ├── qr.py
│   │   │   ├── reports.py
│   │   │   └── admin.py
│   │   ├── utils/                  # Helper utilities
│   │   │   ├── qr_code.py          # QR Code generation helper
│   │   │   ├── pdf_export.py       # PDF pass & report generation
│   │   │   ├── excel_export.py     # Excel export helper
│   │   │   └── seed_data.py        # Database seeding utility
│   │   └── main.py                 # FastAPI application setup & CORS configuration
│   ├── requirements.txt
│   └── run.py                      # Uvicorn entrypoint script
└── frontend/
    ├── src/
    │   ├── components/             # Reusable UI components
    │   │   ├── Layout.tsx          # Main App Shell with Sidebar & Topbar
    │   │   ├── Sidebar.tsx         # Navigation Sidebar with Role filtering
    │   │   ├── Header.tsx          # Top Bar with Profile & Dark Mode Toggle
    │   │   ├── QuickStatsCard.tsx  # Dashboard Metric KPI cards
    │   │   ├── QRScannerModal.tsx  # Interactive QR scanner component
    │   │   ├── PrintPassModal.tsx  # Badge print preview modal with QR code
    │   │   ├── ProtectedRoute.tsx  # Auth & Role wrapper
    │   │   └── ThemeToggle.tsx     # Light/Dark mode switcher
    │   ├── context/
    │   │   ├── AuthContext.tsx     # Auth state, login/logout logic
    │   │   └── ThemeContext.tsx    # Light/Dark mode context
    │   ├── pages/
    │   │   ├── Login.tsx           # Modern animated login page
    │   │   ├── Dashboard.tsx       # Live dashboard with KPI charts & activity
    │   │   ├── Visitors.tsx        # Visitor registration, photo capture, list & pass print
    │   │   ├── EmployeePasses.tsx  # Exit pass request & manager approval UI
    │   │   ├── MaterialPasses.tsx  # Asset outward pass & return tracking UI
    │   │   ├── Vehicles.tsx        # Vehicle entry/exit & parking spot tracking UI
    │   │   ├── QRScan.tsx          # Security guard fast QR scanner UI
    │   │   ├── Reports.tsx         # Filterable reports with PDF/Excel export
    │   │   └── Admin.tsx           # User management, department & audit logs
    │   ├── services/
    │   │   └── api.ts              # Axios HTTP client with interceptors
    │   ├── types/
    │   │   └── index.ts            # Shared TypeScript data models
    │   ├── App.tsx                 # Route definitions
    │   ├── main.tsx
    │   └── index.css               # Tailwind CSS & custom design tokens
    ├── package.json
    ├── tailwind.config.js
    ├── vite.config.ts
    └── index.html
```

---

## Proposed Changes & File Details

### Backend Component (`Python / FastAPI`)

#### [NEW] [backend/requirements.txt](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/requirements.txt)
- Dependencies: `fastapi`, `uvicorn`, `sqlalchemy`, `pydantic`, `python-jose[cryptography]`, `passlib[bcrypt]`, `python-multipart`, `qrcode[pil]`, `reportlab`, `openpyxl`, `jinja2`, `python-dotenv`.

#### [NEW] [backend/app/core/config.py](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/app/core/config.py)
- Configuration variables: JWT Secret Key, Token Expiration, Database URL fallback, CORS origins.

#### [NEW] [backend/app/core/database.py](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/app/core/database.py)
- SQLAlchemy database connection engine, session maker, and Base model declarations.

#### [NEW] [backend/app/core/security.py](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/app/core/security.py)
- Bcrypt password hashing functions, JWT token creation, decoding, and FastAPI `OAuth2PasswordBearer` current user dependency with RBAC validation.

#### [NEW] [backend/app/models/](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/app/models/)
- `user.py`: User account table with roles (`admin`, `guard`, `receptionist`, `manager`, `employee`, `hr`).
- `department.py`: Company departments table.
- `visitor.py`: Visitor registry with unique `visitor_code`, host employee ID, check-in/out times, purpose, status (`checked_in`, `checked_out`, `expected`).
- `employee_pass.py`: Employee exit request with `pass_code`, reason, approval status (`pending`, `approved`, `rejected`), exit/entry timestamps.
- `material_pass.py`: Material outward pass with item list, serials, returnable boolean, return status (`outward`, `returned`, `partially_returned`).
- `vehicle_entry.py`: Vehicle entry/exit log with plate number, vehicle type, driver name, visitor/employee relation, parking location.
- `audit_log.py`: Audit trail logging user actions, IP address, and timestamp.

#### [NEW] [backend/app/routers/](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/app/routers/)
- `auth.py`: `/api/auth/login`, `/api/auth/me`, `/api/auth/logout`.
- `dashboard.py`: Summary metrics endpoint `/api/dashboard/stats`, recent activities, graph charts data.
- `visitors.py`: CRUD operations for visitors, check-in, check-out, badge print data API.
- `employee_passes.py`: Request exit, manager approval endpoint, security check-out/check-in verification.
- `material_passes.py`: Request material pass, approval endpoint, security verification & return logging.
- `vehicles.py`: Log vehicle entry/exit, list active vehicles inside.
- `qr.py`: `/api/qr/verify/{code}` - scanner API returning pass type, status, subject details, and actionable buttons.
- `reports.py`: `/api/reports/visitors/pdf`, `/api/reports/visitors/excel`, `/api/reports/employees/excel`, etc.
- `admin.py`: User creation/management, department management, system settings, audit logs API.

#### [NEW] [backend/app/utils/seed_data.py](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/app/utils/seed_data.py)
- Automatic initial database seeder that populates default departments, admin user, guard user, manager user, employee user, sample visitors, sample employee exit passes, and sample vehicle entries upon startup.

#### [NEW] [backend/main.py](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/backend/main.py)
- FastAPI main entry point initializing CORS middleware, database tables creation, static uploads mounting, database seeding on startup, and router registration.

---

### Frontend Component (`React / TypeScript / Tailwind CSS`)

#### [NEW] [frontend/package.json](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/package.json)
- Frontend dependencies: `react`, `react-dom`, `react-router-dom`, `axios`, `lucide-react`, `recharts`, `html5-qrcode`, `qrcode.react`, `clsx`, `tailwind-merge`, `vite`, `typescript`, `@types/node`.

#### [NEW] [frontend/src/context/AuthContext.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/context/AuthContext.tsx)
- Provides authentication state, stored JWT token, logged-in user profile, role helper functions (`hasRole`, `isAdmin`, `isGuard`, `isManager`), and logout behavior.

#### [NEW] [frontend/src/context/ThemeContext.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/context/ThemeContext.tsx)
- Provides dark/light theme switching with local storage persistence and CSS root class toggling.

#### [NEW] [frontend/src/pages/Dashboard.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/Dashboard.tsx)
- Visual metrics cards (Visitors today, Employees inside, Pending requests, Active vehicles), interactive Recharts (Visitor trends, Pass breakdown), quick action buttons (New Visitor, Quick Scan, New Exit Pass), and live activity stream.

#### [NEW] [frontend/src/pages/Visitors.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/Visitors.tsx)
- Visitor management table with filter by status/date/search, modal to register visitors with camera/photo upload option, auto-generated unique ID, and instant gate pass print modal with QR code.

#### [NEW] [frontend/src/pages/EmployeePasses.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/EmployeePasses.tsx)
- Employee exit requests dashboard, request form modal, manager inline approval/rejection panel, and security exit/entry check-in actions.

#### [NEW] [frontend/src/pages/MaterialPasses.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/MaterialPasses.tsx)
- Material outward gate pass request UI with returnable/non-returnable tagging, itemized entries, approval controls, and material return logging.

#### [NEW] [frontend/src/pages/Vehicles.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/Vehicles.tsx)
- Vehicle tracking grid for visitor/company vehicles, parking bay allocation, entry/exit timestamp logging, and vehicle pass printing.

#### [NEW] [frontend/src/pages/QRScan.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/QRScan.tsx)
- Security Guard live QR code camera scanner & manual entry lookup tool. Scans pass QR code, displays instant validation badge (APPROVED / PENDING / CHECKED OUT), and provides 1-click Check-In / Check-Out verification.

#### [NEW] [frontend/src/pages/Reports.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/Reports.tsx)
- Comprehensive analytics & reports UI with date filtering, category tabs (Visitors, Employees, Material, Vehicles), and download buttons for PDF Gate Pass reports and Excel spreadsheets.

#### [NEW] [frontend/src/pages/Admin.tsx](file:///c:/Users/Kavirajsinh%20solanki/OneDrive/Desktop/Projects/frontend/src/pages/Admin.tsx)
- User management table (Create User modal, Role picker, Department assignment, Active status switch), Department management, System configurations, and Audit Log viewer.

---

## Verification Plan

### Automated Tests & Checks
1. **Backend Validation**:
   - Run Python type checks and syntax validation using `python -m py_compile app/main.py`.
   - Run FastAPI server test launch script to verify DB tables auto-creation and seeding logic.
2. **Frontend Validation**:
   - Run TypeScript type checking and production build check via `npm run build` inside the `frontend` directory.

### Manual Verification
1. **Authentication & RBAC**:
   - Test login as `admin@securegate.com` -> verify full access to Admin, Reports, and all modules.
   - Test login as `guard@securegate.com` -> verify streamlined access to QR Scan, Visitor Check-in/Out, Vehicle Entries.
   - Test login as `manager@securegate.com` -> verify Approval tabs for Employee & Material exit passes.
2. **Visitor & Gate Pass Flow**:
   - Register a new visitor -> verify Visitor Code generation & QR code creation.
   - Click "Print Pass" -> check badge format with QR code and printable styling.
3. **QR Verification Flow**:
   - Open QR Scan page -> enter generated code or scan QR -> verify status display and action buttons for exit/entry verification.
4. **Export Reports Flow**:
   - Test Excel export download endpoint.
   - Test PDF report download endpoint.
5. **Theme Switching**:
   - Toggle Light / Dark mode on header and verify modern high-contrast styling across all pages.
