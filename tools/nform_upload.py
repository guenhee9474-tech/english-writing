"""반마다 만든 나이스 과목세특 업로드 서식(.xlsx)의 글(J열)을 학번별로 수행평가 서버에 올립니다.
채점 화면 그 반 탭의 '나이스 업로드 서식 받기' 단추가 그 반 명단(반/번호·성명)과 합쳐 같은 서식 파일을 만듭니다
(교장실 #3801·#3807).

    py -3.12 tools/nform_upload.py                       기본 폴더(수업자료부 결과, 아래 DEFAULT_DIR)의 파일 모두 올리기
    py -3.12 tools/nform_upload.py <파일 또는 폴더> ...  그 파일만
    ... --dry                                            검사만 (올리지 않음)

서버로는 학번(학년·반/번호로 만듦)과 J열 글만 보냅니다. 이름·학생개인번호는 보내지 않습니다.
올리기 전에 나이스 서식과 같은지 봅니다:
  시트 하나 '과목별세부능력및특기사항', 1행 11칸(학년도·학기·학년·학생개인번호·과목·과목코드·반/번호·성명·
  학적변동구분·세부능력 및 특기사항·영재·발명교육 기록사항), 학생 줄의 학년·반이 모두 같음(→ 그 반 탭).
  파일 이름·시트 이름·제목 줄에 '예시·초안·AI' 같은 말이 있으면 멈춥니다(교사 결정: 대신 써 준 느낌 없게).
같은 반을 다시 올리면 바뀝니다(반마다 하나). 글이 하나도 없는 반은 올리지 않습니다(빈 칸으로 덮어쓰는 사고 막기).

보안: 교사 열쇠는 ai_marks.py 와 같은 %LOCALAPPDATA%\\SchoolAgent\\grading\\settings.json 에서 읽습니다(없으면
'py -3.12 tools/ai_marks.py --setup'). 화면에는 파일 이름·반·학생 수만 찍고 학생 이름·번호는 찍지 않습니다.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ai_marks  # noqa: E402  (SCRIPT_URL·server·settings_path 를 같이 씀)

SHEET = "과목별세부능력및특기사항"
HEAD = ["학년도", "학기", "학년", "학생개인번호", "과목", "과목코드", "반/번호", "성명", "학적변동구분",
        "세부능력 및 특기사항", "영재·발명교육 기록사항"]
BANNED = re.compile(r"예시|초안|AI|인공지능|자동\s*작성|대신", re.I)
MAX_JSON = 48000   # 서버 NFORM_MAX 와 같게
MAX_TEXT = 2000    # 서버 NFORM_TEXT_MAX 와 같게
DEFAULT_DIR = Path.home() / "Desktop" / "2026 수업" / "2학기" / "세특" / "공통영어2 과목세특 5~9반 (쓰기 수행평가)"


class FormError(Exception):
    pass


def _norm(v) -> str:
    return re.sub(r"\s+", "", str(v if v is not None else ""))


def check_file(path: Path) -> dict:
    """나이스 서식인지 보고 {c: '1학년 5반', n: 학생 수, items: {학번: 글}, name} — 아니면 FormError."""
    import openpyxl
    import warnings
    name = path.name
    if path.suffix.lower() != ".xlsx":
        raise FormError(f"{name}: .xlsx 파일이 아닙니다")
    if BANNED.search(path.stem):
        raise FormError(f"{name}: 파일 이름에 넣지 않기로 한 말이 있습니다(예시·초안·AI 등)")
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        wb = openpyxl.load_workbook(path)   # read_only 는 나이스 파일의 칸 수를 못 읽음(크기 정보 없음)
    try:
        if wb.sheetnames != [SHEET]:
            raise FormError(f"{name}: 시트가 '{SHEET}' 하나가 아닙니다")
        rows = list(wb[SHEET].iter_rows(values_only=True))
    finally:
        wb.close()
    if not rows or [_norm(x) for x in rows[0][:len(HEAD)]] != [_norm(h) for h in HEAD] or any(_norm(x) for x in rows[0][len(HEAD):]):
        raise FormError(f"{name}: 1행 제목 11칸이 나이스 서식과 다릅니다")
    classes, n, items = set(), 0, {}
    for r in rows[1:]:
        r = list(r) + [None] * (len(HEAD) - len(r))
        if not any(_norm(x) for x in r[:len(HEAD)]):
            continue
        m = re.fullmatch(r"(\d{1,2})/(\d{1,2})", _norm(r[6]))
        g = _norm(r[2])
        if not m or not re.fullmatch(r"\d", g):
            raise FormError(f"{name}: {n + 2}행의 학년·반/번호 꼴이 아닙니다")
        classes.add(f"{int(g)}학년 {int(m.group(1))}반")
        sid = f"{int(g)}{int(m.group(1)):02d}{int(m.group(2)):02d}"
        if sid in items:
            raise FormError(f"{name}: {n + 2}행 반/번호가 앞 줄과 겹칩니다")
        text = str(r[9] if r[9] is not None else "").strip()
        if len(text) > MAX_TEXT:
            raise FormError(f"{name}: {n + 2}행 글이 너무 깁니다({len(text)}자)")
        items[sid] = text
        n += 1
    if n == 0:
        raise FormError(f"{name}: 학생 줄이 없습니다")
    if len(classes) != 1:
        raise FormError(f"{name}: 한 파일에 반이 여럿입니다")
    items = {k: v for k, v in items.items() if v}
    if len(json.dumps(items, ensure_ascii=False)) > MAX_JSON:
        raise FormError(f"{name}: 글이 너무 많습니다")
    return {"c": classes.pop(), "n": n, "items": items, "name": name}


def files_of(args: list[str]) -> list[Path]:
    out: list[Path] = []
    for a in args:
        p = Path(a)
        if p.is_dir():
            out += sorted(x for x in p.glob("*.xlsx") if not x.name.startswith("~$"))
        elif p.exists():
            out.append(p)
        else:
            raise FormError(f"{a}: 없는 경로입니다")
    if not out:
        raise FormError("올릴 .xlsx 가 없습니다")
    return out


def teacher_key() -> str:
    try:
        return json.loads(ai_marks.settings_path().read_text(encoding="utf-8")).get("key") or ""
    except (OSError, ValueError):
        return ""


def run(args: list[str], dry: bool, ask=ai_marks.server) -> int:
    forms = [check_file(p) for p in files_of(args)]
    seen: dict[str, str] = {}
    for f in forms:
        if f["c"] in seen:
            raise FormError(f"{f['c']} 파일이 둘입니다: {seen[f['c']]}, {f['name']}")
        seen[f["c"]] = f["name"]
    for f in forms:
        print(f"검사 통과: {f['c']} · 학생 {f['n']}명 · 글 {len(f['items'])}개 · {f['name']}")
    forms = [f for f in forms if f["items"] or print(f"건너뜀: {f['c']} — 글이 하나도 없음")]
    if dry:
        print("(검사만, 올리지 않음)")
        return 0
    key = teacher_key()
    if not key:
        raise FormError("교사 열쇠가 없습니다 — 먼저 'py -3.12 tools/ai_marks.py --setup'")
    for f in forms:
        res = ask("POST", {"action": "nformPut", "k": key, "cls": f["c"], "items": json.dumps(f["items"], ensure_ascii=False)})
        if not res.get("ok"):
            raise FormError(f"{f['c']} 올리기 실패: {res.get('error') or '알 수 없음'}")
        print(f"올림: {f['c']} 글 {res.get('n')}개")
    return 0


def main(argv: list[str]) -> int:
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
    dry = "--dry" in argv
    args = [a for a in argv if a != "--dry"]
    if args and args[0] in ("-h", "--help"):
        print(__doc__)
        return 0
    if not args:
        args = [str(DEFAULT_DIR)]
    try:
        return run(args, dry)
    except FormError as e:
        print("멈춤: " + str(e))
        return 1
    except OSError as e:
        print("연결 실패: " + type(e).__name__)
        return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
