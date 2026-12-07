from datetime import datetime, timezone
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from backend.app.models.exam import Examination
from backend.app.models.paper import QuestionPaper
from backend.app.models.attempt import ExamAttempt
from backend.app.models.user import User
from backend.app.models.exam_log import ExamActivityLog


async def sync_exam_activity_log(db: AsyncSession, exam_id: str) -> ExamActivityLog | None:
    """Create or update the persistent ExamActivityLog record for an examination."""
    exam_res = await db.execute(select(Examination).where(Examination.id == exam_id))
    exam = exam_res.scalar_one_or_none()
    if not exam:
        return None

    paper_res = await db.execute(select(QuestionPaper).where(QuestionPaper.id == exam.paper_id))
    paper = paper_res.scalar_one_or_none()
    paper_title = paper.title if paper else exam.title

    att_res = await db.execute(
        select(ExamAttempt)
        .options(selectinload(ExamAttempt.result))
        .where(ExamAttempt.exam_id == exam.id)
    )
    attempts = att_res.scalars().all()

    user_res = await db.execute(select(User).where(User.role == "participant"))
    user_names = {u.username: u.full_name for u in user_res.scalars().all()}

    attendees = []
    for att in sorted(attempts, key=lambda a: a.participant_id):
        res = att.result
        attendees.append({
            "roll_id": att.participant_id,
            "name": user_names.get(att.participant_id, att.participant_id),
            "status": att.status,
            "score": round(res.total_score, 2) if res else None,
            "max_marks": round(res.max_possible_marks, 2) if res else exam.total_marks,
            "percentage": round(res.percentage, 2) if res else None,
            "correct_count": res.correct_count if res else None,
            "incorrect_count": res.incorrect_count if res else None,
            "unanswered_count": res.unanswered_count if res else None,
            "submitted_at": att.submitted_at.isoformat() if att.submitted_at else None,
        })

    conducted_date = exam.actual_start_time or exam.scheduled_start_time or exam.created_at
    log_res = await db.execute(select(ExamActivityLog).where(ExamActivityLog.exam_id == exam.id))
    log_entry = log_res.scalar_one_or_none()

    if not log_entry:
        log_entry = ExamActivityLog(
            exam_id=exam.id,
            exam_title=exam.title,
            paper_id=exam.paper_id,
            paper_title=paper_title,
            status=exam.status,
            conducted_date=conducted_date,
            start_time=exam.actual_start_time,
            end_time=exam.actual_end_time,
            total_questions=exam.total_questions or 0,
            total_marks=exam.total_marks or 0.0,
            attended_count=len(attendees),
            attendees_json=attendees,
        )
        db.add(log_entry)
    else:
        log_entry.exam_title = exam.title
        log_entry.paper_id = exam.paper_id
        log_entry.paper_title = paper_title
        log_entry.status = exam.status
        log_entry.conducted_date = conducted_date
        log_entry.start_time = exam.actual_start_time
        log_entry.end_time = exam.actual_end_time
        log_entry.total_questions = exam.total_questions or 0
        log_entry.total_marks = exam.total_marks or 0.0
        log_entry.attended_count = len(attendees)
        log_entry.attendees_json = attendees
        log_entry.is_cleared = False
        log_entry.updated_at = datetime.now(timezone.utc)

    await db.commit()
    await db.refresh(log_entry)
    return log_entry
