"""tools/nform_upload.py 시험 (지어낸 자료만). 실행: python tests/nform_upload_test.py → 마지막 줄 PASS"""
import json, os, sys, tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import openpyxl  # noqa: E402
import nform_upload as nu  # noqa: E402

HEAD = ["학년도", "학기", "학년", "학생개인번호", "과목", "과목코드", "반/번호", "성명", "학적변동\r\n구분", "세부능력 및 특기사항", "영재·발명교육 기록사항"]
D = Path(tempfile.mkdtemp())
results = []


def check(label, cond, detail=""):
    results.append(bool(cond))
    print(("  ok  " if cond else "FAIL  ") + label + ("" if cond else "  " + str(detail)))


def make(name, rows, head=HEAD, sheet=nu.SHEET):
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = sheet
    ws.append(head)
    for r in rows:
        ws.append(r)
    p = D / name
    wb.save(p)
    return p


def row(ban, no, text, nm="가나다"):
    return ["2026", "2", "1", "", "공통영어2", "0003000028", f"{ban}/{no}", nm, "재학", text, ""]


def err(fn):
    try:
        fn()
        return ""
    except nu.FormError as e:
        return str(e)


good = make("2026_2학기_1학년_5반_공통영어2_과목세특.xlsx", [row(5, 1, "첫 글."), row(5, 2, ""), row(5, 13, "셋째 글.")])
f = nu.check_file(good)
check("반·학생 수·학번별 글(빈 글은 뺌)", f["c"] == "1학년 5반" and f["n"] == 3 and f["items"] == {"10501": "첫 글.", "10513": "셋째 글."}, f)
check("이름은 보내는 자료에 없음", "가나다" not in json.dumps(f, ensure_ascii=False))
check("제목 줄이 다르면 멈춤", "제목" in err(lambda: nu.check_file(make("a.xlsx", [row(5, 1, "x")], head=HEAD[:10] + ["다른 칸"]))))
check("시트 이름이 다르면 멈춤", "시트" in err(lambda: nu.check_file(make("b.xlsx", [row(5, 1, "x")], sheet="Sheet1"))))
check("한 파일에 반이 둘이면 멈춤", "반이 여럿" in err(lambda: nu.check_file(make("c.xlsx", [row(5, 1, "x"), row(6, 1, "y")]))))
check("반/번호가 겹치면 멈춤", "겹칩니다" in err(lambda: nu.check_file(make("d.xlsx", [row(5, 1, "x"), row(5, 1, "y")]))))
check("파일 이름에 '초안'이 있으면 멈춤", "넣지 않기로" in err(lambda: nu.check_file(make("5반 초안.xlsx", [row(5, 1, "x")]))))
check("파일 이름에 'AI'가 있으면 멈춤", "넣지 않기로" in err(lambda: nu.check_file(make("5반_AI.xlsx", [row(5, 1, "x")]))))
check("글이 너무 길면 멈춤", "너무 깁니다" in err(lambda: nu.check_file(make("e.xlsx", [row(5, 1, "가" * 2001)]))))

sent = []
nu.teacher_key = lambda: "k" * 24
def fake(method, params):
    sent.append(params)
    return {"ok": True, "n": len(json.loads(params["items"]))}
empty = make("2026_2학기_1학년_6반_공통영어2_과목세특.xlsx", [row(6, 1, ""), row(6, 2, "")])
nu.run([str(good), str(empty)], dry=True, ask=fake)
check("--dry 는 서버에 보내지 않음", sent == [])
nu.run([str(good), str(empty)], dry=False, ask=fake)
check("올리기: 글 있는 반만, nformPut·반·학번별 글만", len(sent) == 1 and sent[0]["action"] == "nformPut" and sent[0]["cls"] == "1학년 5반"
      and set(sent[0]) == {"action", "k", "cls", "items"} and json.loads(sent[0]["items"]) == {"10501": "첫 글.", "10513": "셋째 글."}, sent)
check("같은 반 파일이 둘이면 멈춤", "둘입니다" in err(lambda: nu.run([str(good), str(make("f.xlsx", [row(5, 2, "z")]))], dry=True, ask=fake)))
def bad(method, params):
    return {"error": "BAD_SID"}
check("서버가 거절하면 멈춤", "BAD_SID" in err(lambda: nu.run([str(good)], dry=False, ask=bad)))

print("PASS" if all(results) else "FAIL", f"({sum(results)}/{len(results)})")
