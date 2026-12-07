import os
import pytest
from httpx import AsyncClient, ASGITransport
from backend.app.main import app

@pytest.mark.asyncio
async def test_full_four_aspirant_examination_lifecycle():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        # Step 1: Admin logs in (passwordless ID auth)
        login_res = await ac.post("/api/auth/login", json={"username": "admin"})
        assert login_res.status_code == 200
        admin_token = login_res.json()["access_token"]
        admin_headers = {"Authorization": f"Bearer {admin_token}"}

        # Step 2: Admin uploads TXT question paper
        txt_path = os.path.join("sample_papers", "sample_general_science.txt")
        with open(txt_path, "rb") as f:
            file_bytes = f.read()

        upload_res = await ac.post(
            "/api/papers/upload",
            headers=admin_headers,
            files={"file": ("sample_general_science.txt", file_bytes, "text/plain")},
            data={"title": "General Science Grand Quiz"}
        )
        assert upload_res.status_code == 200
        paper_data = upload_res.json()
        paper_id = paper_data["paper_id"]
        assert paper_data["total_questions"] == 5

        # Step 3: Admin previews and validates paper
        preview_res = await ac.get(f"/api/papers/{paper_id}", headers=admin_headers)
        assert preview_res.status_code == 200
        assert preview_res.json()["is_valid"] is True

        # Step 4: Admin creates and publishes examination with 0.67 negative marking
        create_exam_res = await ac.post("/api/exams", headers=admin_headers, json={
            "title": "Science Interactive Challenge 2026",
            "description": "5 Questions Real-Time Exam",
            "paper_id": paper_id,
            "duration_minutes": 20,
            "positive_marks": 2.0,
            "negative_marking": 0.67,
            "randomize_questions": False,
            "allow_return_previous": True,
            "allow_change_answers": True,
            "late_entry_allowed": True
        })
        assert create_exam_res.status_code == 200
        exam_id = create_exam_res.json()["id"]

        # Step 5: Log in all 4 aspirants (IAS001..IAS004)
        aspirant_ids = ["IAS001", "IAS002", "IAS003", "IAS004"]
        aspirant_tokens = {}
        for a_id in aspirant_ids:
            res = await ac.post("/api/auth/login", json={"username": a_id})
            assert res.status_code == 200
            aspirant_tokens[a_id] = res.json()["access_token"]

        # Step 6: All 4 aspirants enter waiting room
        for a_id in aspirant_ids:
            headers = {"Authorization": f"Bearer {aspirant_tokens[a_id]}"}
            entry_res = await ac.get(f"/api/session/{exam_id}/entry", headers=headers)
            assert entry_res.status_code == 200
            assert entry_res.json()["is_waiting_room"] is True

        # Step 7: Admin starts the examination
        start_res = await ac.post(f"/api/monitoring/{exam_id}/start", headers=admin_headers)
        assert start_res.status_code == 200
        assert start_res.json()["exam"]["status"] == "live"

        # Step 8: Aspirants fetch questions (Verifying Answer Key Protection)
        for a_id in aspirant_ids:
            headers = {"Authorization": f"Bearer {aspirant_tokens[a_id]}"}
            q_res = await ac.get(f"/api/session/{exam_id}/questions", headers=headers)
            assert q_res.status_code == 200
            delivered_q = q_res.json()["questions"]
            assert len(delivered_q) == 5
            for q in delivered_q:
                assert "correct_answer" not in q
                assert "explanation" not in q

        # Step 9: Aspirants answer different combinations:
        # Correct keys: Q1: B, Q2: C, Q3: B, Q4: C, Q5: D
        # IAS001 (JYOSHNA): All 5 correct (10.0 marks)
        # IAS002 (AKASH): 4 correct, 1 incorrect (8.0 - 0.67 = 7.33 marks)
        # IAS003 (ISHAA): 3 correct, 2 unanswered (6.0 marks, 0 deducted for unanswered)
        # IAS004 (SAMYUKTHA): Offline sync with 3 correct, 2 incorrect (6.0 - 1.34 = 4.66 marks)

        a1_headers = {"Authorization": f"Bearer {aspirant_tokens['IAS001']}"}
        for q_num, ans in [(1, 'B'), (2, 'C'), (3, 'B'), (4, 'C'), (5, 'D')]:
            save_res = await ac.post(f"/api/session/{exam_id}/save-answer", headers=a1_headers, json={
                "question_number": q_num,
                "selected_option": ans,
                "is_marked_for_review": False,
                "time_spent_delta": 10.0
            })
            assert save_res.status_code == 200

        a2_headers = {"Authorization": f"Bearer {aspirant_tokens['IAS002']}"}
        for q_num, ans in [(1, 'B'), (2, 'A'), (3, 'B'), (4, 'C'), (5, 'D')]:
            await ac.post(f"/api/session/{exam_id}/save-answer", headers=a2_headers, json={
                "question_number": q_num,
                "selected_option": ans,
                "is_marked_for_review": False,
                "time_spent_delta": 12.0
            })

        a3_headers = {"Authorization": f"Bearer {aspirant_tokens['IAS003']}"}
        for q_num, ans in [(1, 'B'), (2, 'C'), (3, 'B')]:
            await ac.post(f"/api/session/{exam_id}/save-answer", headers=a3_headers, json={
                "question_number": q_num,
                "selected_option": ans,
                "is_marked_for_review": True,
                "time_spent_delta": 15.0
            })

        # Step 10: Session state restore check
        state_res = await ac.get(f"/api/session/{exam_id}/state", headers=a1_headers)
        assert state_res.status_code == 200
        assert state_res.json()["answers"]["1"]["selected_option"] == "B"

        # Step 11: IAS004 offline batch sync
        a4_headers = {"Authorization": f"Bearer {aspirant_tokens['IAS004']}"}
        offline_batch = [
            {"question_number": 1, "selected_option": "B", "is_marked_for_review": False, "time_spent_delta": 8.0},
            {"question_number": 2, "selected_option": "C", "is_marked_for_review": False, "time_spent_delta": 8.0},
            {"question_number": 3, "selected_option": "A", "is_marked_for_review": False, "time_spent_delta": 8.0},
            {"question_number": 4, "selected_option": "A", "is_marked_for_review": False, "time_spent_delta": 8.0},
            {"question_number": 5, "selected_option": "D", "is_marked_for_review": False, "time_spent_delta": 8.0},
        ]
        sync_res = await ac.post(f"/api/session/{exam_id}/sync", headers=a4_headers, json={"answers": offline_batch})
        assert sync_res.status_code == 200
        assert sync_res.json()["synced_count"] == 5

        # Step 12: All 4 aspirants submit
        for a_id in aspirant_ids:
            headers = {"Authorization": f"Bearer {aspirant_tokens[a_id]}"}
            sub_res = await ac.post(f"/api/session/{exam_id}/submit", headers=headers, json={"confirm": True})
            assert sub_res.status_code == 200

        # Step 13: Idempotent resubmit check
        dup_sub = await ac.post(f"/api/session/{exam_id}/submit", headers=a1_headers, json={"confirm": True})
        assert dup_sub.status_code == 200
        assert dup_sub.json()["status"] == "already_submitted"

        # Step 14: Early report blocked before release
        early_report = await ac.get(f"/api/reports/{exam_id}/participant/IAS001", headers=a1_headers)
        assert early_report.status_code == 403

        # Step 15: Admin ends and releases results
        end_res = await ac.post(f"/api/monitoring/{exam_id}/end", headers=admin_headers)
        assert end_res.status_code == 200
        release_res = await ac.post(f"/api/monitoring/{exam_id}/release-results", headers=admin_headers)
        assert release_res.status_code == 200

        # Step 16: Comparison analytics & fractional negative marking verification
        comp_res = await ac.get(f"/api/analytics/{exam_id}/comparison", headers=admin_headers)
        assert comp_res.status_code == 200
        ranked_p = comp_res.json()["participants"]
        assert len(ranked_p) == 4
        assert ranked_p[0]["participant_id"] == "IAS001"
        assert ranked_p[0]["total_score"] == 10.0
        assert ranked_p[1]["participant_id"] == "IAS002"
        assert ranked_p[1]["total_score"] == 7.33
        assert ranked_p[2]["participant_id"] == "IAS003"
        assert ranked_p[2]["total_score"] == 6.0
        assert ranked_p[3]["participant_id"] == "IAS004"
        assert ranked_p[3]["total_score"] == 4.66

        # Step 17: Report card & strict privacy
        a1_report = await ac.get(f"/api/reports/{exam_id}/participant/IAS001", headers=a1_headers)
        assert a1_report.status_code == 200
        assert a1_report.json()["participant_name"] == "JYOSHNA"
        assert a1_report.json()["result"]["total_score"] == 10.0

        unauth_report = await ac.get(f"/api/reports/{exam_id}/participant/IAS002", headers=a1_headers)
        assert unauth_report.status_code == 403

        # Step 18: PDF, Mistakes, CSV, Excel exports
        pdf_res = await ac.get(f"/api/reports/{exam_id}/participant/IAS001/pdf", headers=a1_headers)
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"

        mistakes_res = await ac.get(f"/api/reports/{exam_id}/participant/IAS002/mistakes", headers=a2_headers)
        assert mistakes_res.status_code == 200
        assert len(mistakes_res.json()["questions"]) == 5

        csv_res = await ac.get(f"/api/reports/{exam_id}/export/csv", headers=admin_headers)
        assert csv_res.status_code == 200
        assert "Participant ID" in csv_res.text
        assert "JYOSHNA" in csv_res.text

        excel_res = await ac.get(f"/api/reports/{exam_id}/export/excel", headers=admin_headers)
        assert excel_res.status_code == 200

        # Step 19: Exam Activity Logs verification & CSV export
        logs_res = await ac.get("/api/reports/exam-logs", headers=admin_headers)
        assert logs_res.status_code == 200
        logs = logs_res.json()
        assert any(l["exam_id"] == exam_id and l["attended_count"] == 4 for l in logs)

        logs_csv = await ac.get("/api/reports/exam-logs/export/csv", headers=admin_headers)
        assert logs_csv.status_code == 200
        assert "SAMYUKTHA" in logs_csv.text

        # Step 20: Manual Delete Exam and Delete Paper (with cascade)
        del_exam_res = await ac.delete(f"/api/exams/{exam_id}", headers=admin_headers)
        assert del_exam_res.status_code == 200

        del_paper_res = await ac.delete(f"/api/papers/{paper_id}", headers=admin_headers)
        assert del_paper_res.status_code == 200
