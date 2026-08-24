from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class VehicleEntry(Base):
    __tablename__ = "vehicle_entries"

    id = Column(Integer, primary_key=True, index=True)
    pass_code = Column(String, unique=True, index=True, nullable=False) # e.g. VEH-20260730-001
    vehicle_number = Column(String, index=True, nullable=False)
    vehicle_type = Column(String, default="Car") # Car, Bike, Truck, EV, Van
    driver_name = Column(String, nullable=False)
    driver_phone = Column(String, nullable=True)
    
    owner_type = Column(String, default="visitor") # visitor, employee, company
    visitor_id = Column(Integer, ForeignKey("visitors.id"), nullable=True)
    employee_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    
    parking_slot = Column(String, nullable=True)
    purpose = Column(String, nullable=True)
    
    entry_time = Column(DateTime, default=datetime.utcnow)
    exit_time = Column(DateTime, nullable=True)
    status = Column(String, default="inside") # inside, checked_out
    notes = Column(Text, nullable=True)

    visitor = relationship("Visitor")
    employee = relationship("User")
