import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, JSON
from backend.app.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class ExamActivityLog(Base):
    __tablename__ = "exam_activity_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    exam_id = Column(String(36), nullable=False, unique=True, index=True)
    exam_title = Column(String(200), nullable=False)
    paper_id = Column(String(36), nullable=True)
    paper_title = Column(String(200), nullable=True)
    status = Column(String(50), nullable=False, default="scheduled")
    conducted_date = Column(DateTime, nullable=True)
    start_time = Column(DateTime, nullable=True)
    end_time = Column(DateTime, nullable=True)
    total_questions = Column(Integer, default=0)
    total_marks = Column(Float, default=0.0)
    attended_count = Column(Integer, default=0)
    attendees_json = Column(JSON, nullable=False, default=list)
    is_cleared = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "exam_id": self.exam_id,
            "exam_title": self.exam_title,
            "paper_id": self.paper_id,
            "paper_title": self.paper_title,
            "status": self.status,
            "conducted_date": self.conducted_date.isoformat() if self.conducted_date else None,
            "start_time": self.start_time.isoformat() if self.start_time else None,
            "end_time": self.end_time.isoformat() if self.end_time else None,
            "total_questions": self.total_questions,
            "total_marks": self.total_marks,
            "attended_count": self.attended_count,
            "attendees": self.attendees_json or [],
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
