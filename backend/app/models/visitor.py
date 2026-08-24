from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class Visitor(Base):
    __tablename__ = "visitors"

    id = Column(Integer, primary_key=True, index=True)
    visitor_code = Column(String, unique=True, index=True, nullable=False) # e.g. VIS-20260730-101
    full_name = Column(String, nullable=False)
    phone_number = Column(String, nullable=False)
    email = Column(String, nullable=True)
    company_name = Column(String, nullable=True)
    gov_id_type = Column(String, nullable=True) # Aadhaar, Passport, Driving License, etc.
    gov_id_number = Column(String, nullable=True)
    purpose = Column(String, nullable=False)
    
    host_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    host_name = Column(String, nullable=True) # Fallback display name
    department_id = Column(Integer, ForeignKey("departments.id"), nullable=True)
    
    badge_number = Column(String, nullable=True)
    photo_url = Column(String, nullable=True)
    status = Column(String, default="checked_in") # expected, checked_in, checked_out, expired
    
    check_in_time = Column(DateTime, default=datetime.utcnow)
    check_out_time = Column(DateTime, nullable=True)
    expected_exit_time = Column(DateTime, nullable=True)
    notes = Column(Text, nullable=True)
    carrying_items = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    host_user = relationship("User", foreign_keys=[host_user_id])
    department = relationship("Department")
