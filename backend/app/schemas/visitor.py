from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class VisitorCreate(BaseModel):
    full_name: str
    phone_number: str
    email: Optional[str] = None
    company_name: Optional[str] = None
    gov_id_type: Optional[str] = None
    gov_id_number: Optional[str] = None
    purpose: str
    host_user_id: Optional[int] = None
    host_name: Optional[str] = None
    department_id: Optional[int] = None
    expected_exit_time: Optional[datetime] = None
    photo_url: Optional[str] = None
    notes: Optional[str] = None
    carrying_items: Optional[List[str]] = None

class VisitorOut(BaseModel):
    id: int
    visitor_code: str
    full_name: str
    phone_number: str
    email: Optional[str] = None
    company_name: Optional[str] = None
    gov_id_type: Optional[str] = None
    gov_id_number: Optional[str] = None
    purpose: str
    host_user_id: Optional[int] = None
    host_name: Optional[str] = None
    department_id: Optional[int] = None
    badge_number: Optional[str] = None
    photo_url: Optional[str] = None
    status: str
    check_in_time: datetime
    check_out_time: Optional[datetime] = None
    expected_exit_time: Optional[datetime] = None
    notes: Optional[str] = None
    carrying_items: Optional[List[str]] = None

    class Config:
        from_attributes = True
