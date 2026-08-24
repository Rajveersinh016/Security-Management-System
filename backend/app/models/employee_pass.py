from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base

class EmployeePass(Base):
    __tablename__ = "employee_passes"

    id = Column(Integer, primary_key=True, index=True)
    pass_code = Column(String, unique=True, index=True, nullable=False) # e.g. EMP-20260730-001
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    pass_type = Column(String, default="official") # official, personal
    reason = Column(Text, nullable=False)
    
    expected_exit_time = Column(DateTime, nullable=False)
    expected_return_time = Column(DateTime, nullable=True)
    actual_exit_time = Column(DateTime, nullable=True)
    actual_return_time = Column(DateTime, nullable=True)
    
    status = Column(String, default="pending") # pending, approved, rejected, out, returned, expired
    approved_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    approval_comments = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", foreign_keys=[user_id])
    approved_by = relationship("User", foreign_keys=[approved_by_id])
