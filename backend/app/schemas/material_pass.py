from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class MaterialPassCreate(BaseModel):
    is_returnable: bool = True
    items_description: str
    quantity_details: str
    serial_numbers: Optional[str] = None
    destination: str
    carrier_person_name: str
    carrier_vehicle_no: Optional[str] = None
    expected_return_date: Optional[datetime] = None

class MaterialPassOut(BaseModel):
    id: int
    pass_code: str
    requested_by_id: int
    is_returnable: bool
    items_description: str
    quantity_details: str
    serial_numbers: Optional[str] = None
    destination: str
    carrier_person_name: str
    carrier_vehicle_no: Optional[str] = None
    expected_return_date: Optional[datetime] = None
    actual_out_time: Optional[datetime] = None
    actual_return_time: Optional[datetime] = None
    status: str
    approved_by_id: Optional[int] = None
    approval_comments: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
