from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class EmployeePassCreate(BaseModel):
    pass_type: str = "official" # official, personal
    reason: str
    expected_exit_time: datetime
    expected_return_time: Optional[datetime] = None

class EmployeePassApproval(BaseModel):
    status: str # approved, rejected
    comments: Optional[str] = None

class EmployeePassOut(BaseModel):
    id: int
    pass_code: str
    user_id: int
    user_name: Optional[str] = None
    pass_type: str
    reason: str
    expected_exit_time: datetime
    expected_return_time: Optional[datetime] = None
    actual_exit_time: Optional[datetime] = None
    actual_return_time: Optional[datetime] = None
    status: str
    approved_by_id: Optional[int] = None
    approval_comments: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
