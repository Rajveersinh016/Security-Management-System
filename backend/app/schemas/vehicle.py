from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class VehicleEntryCreate(BaseModel):
    vehicle_number: str
    vehicle_type: str = "Car"
    driver_name: str
    driver_phone: Optional[str] = None
    owner_type: str = "visitor" # visitor, employee, company
    visitor_id: Optional[int] = None
    employee_id: Optional[int] = None
    parking_slot: Optional[str] = None
    purpose: Optional[str] = None
    notes: Optional[str] = None

class VehicleEntryOut(BaseModel):
    id: int
    pass_code: str
    vehicle_number: str
    vehicle_type: str
    driver_name: str
    driver_phone: Optional[str] = None
    owner_type: str
    visitor_id: Optional[int] = None
    employee_id: Optional[int] = None
    parking_slot: Optional[str] = None
    purpose: Optional[str] = None
    entry_time: datetime
    exit_time: Optional[datetime] = None
    status: str
    notes: Optional[str] = None

    class Config:
        from_attributes = True
