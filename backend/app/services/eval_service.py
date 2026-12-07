from typing import List, Dict, Any, Optional

def evaluate_participant_attempt(
    questions_snapshot: List[Dict[str, Any]],
    saved_answers: Dict[int, Dict[str, Any]],
    positive_marks_default: float = 1.0,
    negative_marks_default: float = 0.0,
) -> Dict[str, Any]:
    """
    Evaluates aspirant answers against the immutable questions snapshot.
    - Unanswered/skipped questions deduct 0 marks.
    - Only incorrectly answered questions deduct the configured negative_marks.
    - total_score = sum(correct * marks) - sum(incorrect * negative_marks), rounded to 2 decimals.
    """
    total_score = 0.0
    max_possible_marks = 0.0
    correct_count = 0
    incorrect_count = 0
    unanswered_count = 0
    marked_for_review_count = 0
    total_time_seconds = 0.0

    question_times = []
    attempted_question_times = []
    topic_breakdown: Dict[str, Dict[str, Any]] = {}
    question_details: List[Dict[str, Any]] = []

    for q in questions_snapshot:
        q_num = q.get("question_number", 1)
        q_text = q.get("question_text", "")
        opt_a = q.get("option_a", "")
        opt_b = q.get("option_b", "")
        opt_c = q.get("option_c", "")
        opt_d = q.get("option_d", "")
        correct_ans = (q.get("correct_answer") or "").strip().upper()

        raw_pos = q.get("marks")
        q_pos_marks = float(raw_pos) if raw_pos is not None else float(positive_marks_default)
        raw_neg = q.get("negative_marks")
        q_neg_marks = abs(float(raw_neg)) if raw_neg is not None else abs(float(negative_marks_default))

        topic = q.get("topic") or "General"
        difficulty = q.get("difficulty") or "Medium"

        max_possible_marks += q_pos_marks

        if topic not in topic_breakdown:
            topic_breakdown[topic] = {
                "topic": topic,
                "total": 0,
                "correct": 0,
                "incorrect": 0,
                "unanswered": 0,
                "score": 0.0,
                "max_score": 0.0,
                "accuracy": 0.0
            }
        topic_breakdown[topic]["total"] += 1
        topic_breakdown[topic]["max_score"] += q_pos_marks

        ans_entry = saved_answers.get(q_num, {})
        raw_selected = ans_entry.get("selected_option")
        selected = str(raw_selected).strip().upper() if raw_selected is not None and str(raw_selected).strip() else None
        is_marked = bool(ans_entry.get("is_marked_for_review", False))
        time_spent = float(ans_entry.get("time_spent_seconds", 0.0))

        if is_marked:
            marked_for_review_count += 1

        total_time_seconds += time_spent
        question_times.append(time_spent)

        if not selected:
            # Unanswered/skipped: strictly 0 marks awarded and 0 negative deduction
            unanswered_count += 1
            awarded_marks = 0.0
            status = "unanswered"
            topic_breakdown[topic]["unanswered"] += 1
        elif selected == correct_ans:
            # Correct response
            correct_count += 1
            awarded_marks = q_pos_marks
            total_score += awarded_marks
            status = "correct"
            attempted_question_times.append(time_spent)
            topic_breakdown[topic]["correct"] += 1
            topic_breakdown[topic]["score"] += awarded_marks
        else:
            # Incorrect response: deduct configured negative_marks
            incorrect_count += 1
            awarded_marks = -q_neg_marks
            total_score += awarded_marks
            status = "incorrect"
            attempted_question_times.append(time_spent)
            topic_breakdown[topic]["incorrect"] += 1
            topic_breakdown[topic]["score"] += awarded_marks

        question_details.append({
            "question_number": q_num,
            "question_text": q_text,
            "option_a": opt_a,
            "option_b": opt_b,
            "option_c": opt_c,
            "option_d": opt_d,
            "selected_option": selected,
            "correct_answer": correct_ans,
            "status": status,
            "marks_awarded": round(awarded_marks, 2),
            "max_marks": round(q_pos_marks, 2),
            "negative_marks": round(q_neg_marks, 2),
            "time_spent_seconds": round(time_spent, 1),
            "is_marked_for_review": is_marked,
            "explanation": q.get("explanation", ""),
            "option_a_explanation": q.get("option_a_explanation", ""),
            "option_b_explanation": q.get("option_b_explanation", ""),
            "option_c_explanation": q.get("option_c_explanation", ""),
            "option_d_explanation": q.get("option_d_explanation", ""),
            "topic": topic,
            "difficulty": difficulty
        })

    total_q = len(questions_snapshot)
    attempted_count = correct_count + incorrect_count

    rounded_total_score = round(total_score, 2)
    rounded_max_marks = round(max_possible_marks, 2)

    percentage = (rounded_total_score / rounded_max_marks * 100.0) if rounded_max_marks > 0 else 0.0
    percentage = max(0.0, percentage)

    accuracy = (correct_count / attempted_count * 100.0) if attempted_count > 0 else 0.0
    attempt_rate = (attempted_count / total_q * 100.0) if total_q > 0 else 0.0
    completion_rate = attempt_rate

    avg_time_per_question = (total_time_seconds / total_q) if total_q > 0 else 0.0
    avg_time_per_attempted = (sum(attempted_question_times) / attempted_count) if attempted_count > 0 else 0.0
    fastest_time = min(attempted_question_times) if attempted_question_times else None
    slowest_time = max(attempted_question_times) if attempted_question_times else None

    for top_data in topic_breakdown.values():
        att = top_data["correct"] + top_data["incorrect"]
        top_data["accuracy"] = round((top_data["correct"] / att * 100.0), 2) if att > 0 else 0.0
        top_data["score"] = round(top_data["score"], 2)
        top_data["max_score"] = round(top_data["max_score"], 2)

    return {
        "total_score": rounded_total_score,
        "max_possible_marks": rounded_max_marks,
        "percentage": round(percentage, 2),
        "correct_count": correct_count,
        "incorrect_count": incorrect_count,
        "unanswered_count": unanswered_count,
        "marked_for_review_count": marked_for_review_count,
        "accuracy": round(accuracy, 2),
        "attempt_rate": round(attempt_rate, 2),
        "completion_rate": round(completion_rate, 2),
        "total_time_seconds": round(total_time_seconds, 1),
        "avg_time_per_question": round(avg_time_per_question, 1),
        "avg_time_per_attempted_question": round(avg_time_per_attempted, 1),
        "fastest_question_time": round(fastest_time, 1) if fastest_time is not None else None,
        "slowest_question_time": round(slowest_time, 1) if slowest_time is not None else None,
        "topic_breakdown": list(topic_breakdown.values()),
        "question_details": question_details
    }
