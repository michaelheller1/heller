"""בונה את תבנית_מעקב.xlsx. הרצה: python3 build_tracker.py"""
import json
from datetime import date, timedelta
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

HERE = Path(__file__).parent
OUT = HERE.parent / 'תבנית_מעקב.xlsx'
MSG = json.loads((HERE / 'messages.json').read_text(encoding='utf-8'))
N = 2000  # שורות מוכנות
HEAD = PatternFill('solid', fgColor='0E5E6F')
INPUT = PatternFill('solid', fgColor='FFFFFF')
CALC = PatternFill('solid', fgColor='EEF3F4')
DEMO = PatternFill('solid', fgColor='FFF4E0')
thin = Side(style='thin', color='BFC8CC')
BOX = Border(top=thin, bottom=thin, left=thin, right=thin)
WRAP = Alignment(horizontal='right', vertical='top', wrap_text=True)

wb = Workbook()


def header(ws, cols, widths):
    ws.sheet_view.rightToLeft = True
    for i, (h, w) in enumerate(zip(cols, widths), start=1):
        c = ws.cell(row=1, column=i, value=h)
        c.font = Font(bold=True, color='FFFFFF')
        c.fill = HEAD
        c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
        ws.column_dimensions[c.column_letter].width = w
    ws.row_dimensions[1].height = 34
    ws.freeze_panes = 'C2'
    ws.auto_filter.ref = f"A1:{ws.cell(row=1, column=len(cols)).column_letter}{N}"


def dv(ws, col, values, rows=N):
    v = DataValidation(type='list', formula1='"' + ','.join(values) + '"', allow_blank=True)
    ws.add_data_validation(v)
    v.add(f'{col}2:{col}{rows}')


# ---------- הוראות ----------
ws = wb.active
ws.title = 'הוראות'
ws.sheet_view.rightToLeft = True
ws.column_dimensions['A'].width = 110
lines = [
    ('תבנית מעקב: הודעות וואטסאפ ללידים במאגר (שלב 0, פיילוט)', True),
    ('', False),
    ('1. "לידים": שורה לכל ליד בפיילוט, בשתי הקבוצות. עמודות לבנות = הקלדה. עמודות אפורות = נוסחה, לא לגעת.', False),
    ('2. כל בוקר: מסננים את "מוכן להודעה?" = כן, ובוחרים את ההודעה המתאימה למועד מתוך "ספריית הודעות".', False),
    ('3. כל הודעה שתוכננה = שורה ב"יומן שליחות". ממלאים "נשלח בפועל", ובהמשך "נקרא" ו"תגובה".', False),
    ('4. אחרי כל הודעה מעדכנים ב"לידים" את "תאריך הודעה אחרונה", "קוד הודעה אחרונה" ו"רצף ללא תגובה" (מאפסים ל-0 כשיש תגובה).', False),
    ('5. "מדדים" מתעדכן לבד. ראש הצוות בודק אותו כל יום ה\'.', False),
    ('6. קבוצה: "טיפול" = מקבלים הודעות. "ביקורת" = שיחות בלבד, ולא שואלים אותם על הסכמה. החלוקה נקבעת פעם אחת, באקראי (למשל לפי ספרה אחרונה זוגית או אי-זוגית).', False),
    ('7. "מקור פנייה": ממלאים רק כשהליד פנה אלינו בעצמו (וואטסאפ/טלפון/אחר). זה בסיס למדד הפניות היזומות.', False),
    ('8. אסור לרשום כאן מידע רפואי או תפקודי מעבר ל"מרחק מהרמה הבאה".', False),
    ('', False),
    ('השורות המסומנות בכתום הן דוגמה. מוחקים אותן לפני תחילת העבודה.', True),
]
for i, (t, b) in enumerate(lines, start=1):
    c = ws.cell(row=i, column=1, value=t)
    c.font = Font(bold=b, size=14 if i == 1 else 11)
    c.alignment = WRAP

# ---------- לידים ----------
L = wb.create_sheet('לידים')
cols = ['מזהה ליד', 'שם פרטי', 'קבוצה', 'סניף', 'טלפון לוואטסאפ', 'של מי המספר', 'מרחק מהרמה הבאה',
        'הסכמה לוואטסאפ', 'תאריך הסכמה', 'מזהה הקלטה', 'הסר מוואטסאפ', 'נציגה מלווה', 'תאריך שיחה אחרונה',
        'תאריך שיחה הבאה', 'תאריך הודעה אחרונה', 'קוד הודעה אחרונה', 'רצף ללא תגובה', 'יום הולדת', 'סטטוס',
        'מקור פנייה', 'מוכן להודעה?', 'שיחה באיחור?', 'יום הולדת היום?']
widths = [10, 12, 10, 10, 14, 12, 12, 12, 12, 12, 11, 12, 13, 13, 13, 11, 10, 12, 13, 11, 12, 11, 11]
header(L, cols, widths)
dv(L, 'C', ['טיפול', 'ביקורת'])
dv(L, 'F', ['ליד', 'בן/בת זוג', 'ילד/ה', 'אחר'])
dv(L, 'G', ['0.5', '1', '2'])
dv(L, 'H', ['כן', 'לא', 'לא נשאל'])
dv(L, 'K', ['כן', 'לא'])
dv(L, 'S', ['במאגר', 'הועבר לביקור', 'לקוח', 'בחר מתחרה', 'נסגר'])
dv(L, 'T', ['וואטסאפ', 'טלפון', 'אחר'])
calc_cols = 'NUVW'
for r in range(2, N + 1):
    L[f'N{r}'] = f'=IF(M{r}="","",M{r}+IF(G{r}=0.5,45,IF(G{r}=1,90,180)))'
    L[f'U{r}'] = (f'=IF(A{r}="","",IF(AND(C{r}="טיפול",H{r}="כן",K{r}<>"כן",S{r}="במאגר",Q{r}<4,'
                  f'OR(O{r}="",TODAY()-O{r}>=21)),"כן","לא"))')
    L[f'V{r}'] = f'=IF(OR(A{r}="",N{r}=""),"",IF(TODAY()>N{r},"באיחור",""))'
    L[f'W{r}'] = f'=IF(R{r}="","",IF(AND(MONTH(R{r})=MONTH(TODAY()),DAY(R{r})=DAY(TODAY())),"🎂 כן",""))'
    for col in 'IMNOR':
        L[f'{col}{r}'].number_format = 'dd/mm/yyyy'
    for col in calc_cols:
        L[f'{col}{r}'].fill = CALC
L.conditional_formatting.add(f'U2:U{N}', FormulaRule(formula=['$U2="כן"'], fill=PatternFill('solid', fgColor='C8EFD0')))
L.conditional_formatting.add(f'V2:V{N}', FormulaRule(formula=['$V2="באיחור"'], fill=PatternFill('solid', fgColor='F6D0D0')))

t = date.today()
demo = [
    ['D-1002', 'אסתר', 'טיפול', 'חולון', '050-0000001', 'ליד', 0.5, 'כן', t - timedelta(60), 'REC-5512', 'לא', 'מיכל', t - timedelta(50), None, t - timedelta(30), 'M03', 0, date(1944, t.month, t.day), 'במאגר', None],
    ['D-1004', 'משה', 'טיפול', 'חיפה', '050-0000002', 'ילד/ה', 1, 'כן', t - timedelta(40), 'REC-5520', 'לא', 'רונית', t - timedelta(100), None, t - timedelta(10), 'M01', 1, date(1941, 3, 2), 'במאגר', None],
    ['D-1006', 'שרה', 'טיפול', 'באר שבע', '050-0000003', 'ליד', 2, 'כן', t - timedelta(90), 'REC-5401', 'כן', 'מיכל', t - timedelta(20), None, t - timedelta(45), 'M02', 0, date(1939, 7, 14), 'במאגר', None],
    ['D-1008', 'יעקב', 'טיפול', 'חולון', '050-0000004', 'ליד', 0.5, 'כן', t - timedelta(80), 'REC-5470', 'לא', 'רונית', t - timedelta(30), None, t - timedelta(25), 'M07', 0, date(1946, 1, 9), 'לקוח', 'וואטסאפ'],
    ['D-1001', 'רחל', 'ביקורת', 'חיפה', '050-0000005', 'ליד', 1, 'לא נשאל', None, None, None, 'מיכל', t - timedelta(95), None, None, None, 0, date(1943, 5, 20), 'במאגר', None],
    ['D-1003', 'דוד', 'ביקורת', 'באר שבע', '050-0000006', 'ליד', 0.5, 'לא נשאל', None, None, None, 'רונית', t - timedelta(30), None, None, None, 0, date(1940, 11, 1), 'בחר מתחרה', 'טלפון'],
]
for i, row in enumerate(demo, start=2):
    for j, v in enumerate(row, start=1):
        if j == 14:  # נוסחה
            continue
        c = L.cell(row=i, column=j, value=v)
        c.fill = DEMO

# ---------- יומן שליחות ----------
Y = wb.create_sheet('יומן שליחות')
ycols = ['תאריך מתוכנן', 'מזהה ליד', 'שם (אוטומטי)', 'קבוצה (אוטומטי)', 'קוד הודעה', 'נציגה', 'נשלח בפועל',
         'נקרא (וי כחול)', 'תגובה', 'תאריך תגובה', 'טופל בזמן', 'הועבר לסניף', 'הערה']
header(Y, ycols, [12, 10, 12, 11, 10, 11, 10, 11, 9, 12, 10, 11, 30])
dv(Y, 'E', [m['code'] for m in MSG])
dv(Y, 'G', ['כן', 'לא'])
dv(Y, 'H', ['כן', 'לא'])
dv(Y, 'I', ['ללא', '1', '2', 'הסר', 'אחר'])
dv(Y, 'K', ['כן', 'לא'])
dv(Y, 'L', ['כן', 'לא'])
for r in range(2, N + 1):
    Y[f'C{r}'] = f'=IF(B{r}="","",IFERROR(INDEX(לידים!$B:$B,MATCH(B{r},לידים!$A:$A,0)),"?"))'
    Y[f'D{r}'] = f'=IF(B{r}="","",IFERROR(INDEX(לידים!$C:$C,MATCH(B{r},לידים!$A:$A,0)),"?"))'
    Y[f'C{r}'].fill = CALC
    Y[f'D{r}'].fill = CALC
    Y[f'A{r}'].number_format = 'dd/mm/yyyy'
    Y[f'J{r}'].number_format = 'dd/mm/yyyy'
ydemo = [
    [t - timedelta(30), 'D-1002', 'M03', 'מיכל', 'כן', 'כן', '1', t - timedelta(30), 'כן', 'לא'],
    [t - timedelta(30), 'D-1008', 'M03', 'רונית', 'כן', 'כן', 'ללא', None, None, None],
    [t - timedelta(25), 'D-1008', 'M07', 'רונית', 'כן', 'כן', '2', t - timedelta(25), 'כן', 'כן'],
    [t - timedelta(45), 'D-1006', 'M02', 'מיכל', 'כן', 'כן', 'הסר', t - timedelta(44), 'כן', 'לא'],
    [t - timedelta(10), 'D-1004', 'M01', 'רונית', 'כן', 'לא', 'ללא', None, None, None],
    [t - timedelta(10), 'D-1002', 'M04', 'מיכל', 'לא', None, None, None, None, None],
]
for i, row in enumerate(ydemo, start=2):
    vals = [row[0], row[1], None, None] + row[2:]
    for j, v in enumerate(vals, start=1):
        if j in (3, 4):
            continue
        c = Y.cell(row=i, column=j, value=v)
        c.fill = DEMO

# ---------- ספריית הודעות ----------
S = wb.create_sheet('ספריית הודעות')
header(S, ['קוד', 'שם', 'מתי', 'מצורף', 'יש הצעה / "פרסומת"', 'טקסט ההודעה', 'כשמגיעה תשובה'], [7, 22, 22, 24, 16, 60, 40])
S.freeze_panes = 'B2'
for i, m in enumerate(MSG, start=2):
    for j, v in enumerate([m['code'], m['name'], m['when'], m['attach'], m['ad'], '\n'.join(m['text']), m['reply']], start=1):
        c = S.cell(row=i, column=j, value=v)
        c.alignment = WRAP
        c.border = BOX

# ---------- מדדים ----------
M = wb.create_sheet('מדדים')
M.sheet_view.rightToLeft = True
for col, w in zip('ABCDE', [42, 14, 14, 16, 40]):
    M.column_dimensions[col].width = w
LR, YR = f'לידים!$A$2:$A${N}', f"'יומן שליחות'!$A$2:$A${N}"
lc = lambda c: f'לידים!${c}$2:${c}${N}'
yc = lambda c: f"'יומן שליחות'!${c}$2:${c}${N}"


def title(r, t):
    c = M.cell(row=r, column=1, value=t)
    c.font = Font(bold=True, size=13, color='0E5E6F')


def hdr(r, vals):
    for j, v in enumerate(vals, start=1):
        c = M.cell(row=r, column=j, value=v)
        c.font = Font(bold=True, color='FFFFFF')
        c.fill = HEAD


title(1, 'א. מדדי תוצאה: קבוצת טיפול לעומת קבוצת ביקורת')
hdr(2, ['מדד', 'טיפול', 'ביקורת', 'יחס טיפול/ביקורת', 'הערה'])
rows = [
    ('מספר לידים', f'=COUNTIF({lc("C")},"טיפול")', f'=COUNTIF({lc("C")},"ביקורת")', '', ''),
    ('פניות יזומות ל-100 לידים (מצטבר)', f'=IFERROR(COUNTIFS({lc("C")},"טיפול",{lc("T")},"<>")/B3*100,0)',
     f'=IFERROR(COUNTIFS({lc("C")},"ביקורת",{lc("T")},"<>")/C3*100,0)', '=IFERROR(B4/C4,"–")', 'מדד עיקרי א. יעד: פי 1.5 ומעלה'),
    ('המרה ללקוח (%)', f'=IFERROR(COUNTIFS({lc("C")},"טיפול",{lc("S")},"לקוח")/B3,0)',
     f'=IFERROR(COUNTIFS({lc("C")},"ביקורת",{lc("S")},"לקוח")/C3,0)', '=IFERROR(B5/C5,"–")', 'מדד עיקרי ב'),
    ('בחר מתחרה (%)', f'=IFERROR(COUNTIFS({lc("C")},"טיפול",{lc("S")},"בחר מתחרה")/B3,0)',
     f'=IFERROR(COUNTIFS({lc("C")},"ביקורת",{lc("S")},"בחר מתחרה")/C3,0)', '=IFERROR(B6/C6,"–")', 'רצוי: נמוך יותר בטיפול'),
    ('הועבר לביקור בית (%)', f'=IFERROR(COUNTIFS({lc("C")},"טיפול",{lc("S")},"הועבר לביקור")/B3,0)',
     f'=IFERROR(COUNTIFS({lc("C")},"ביקורת",{lc("S")},"הועבר לביקור")/C3,0)', '=IFERROR(B7/C7,"–")', ''),
]
for i, r in enumerate(rows, start=3):
    for j, v in enumerate(r, start=1):
        M.cell(row=i, column=j, value=v)
for r in (5, 6, 7):
    M[f'B{r}'].number_format = M[f'C{r}'].number_format = '0.0%'
M['B4'].number_format = M['C4'].number_format = '0.0'
for r in range(4, 8):
    M[f'D{r}'].number_format = '0.00'

title(9, 'ב. מדדי הפעלה (קבוצת טיפול)')
hdr(10, ['מדד', 'ערך', 'יעד / סף', '', 'הגדרה'])
sent = f'COUNTIF({yc("G")},"כן")'
ops = [
    ('שיעור הסכמה', f'=IFERROR(COUNTIFS({lc("C")},"טיפול",{lc("H")},"כן")/(COUNTIFS({lc("C")},"טיפול",{lc("H")},"כן")+COUNTIFS({lc("C")},"טיפול",{lc("H")},"לא")),0)', '60% ומעלה', 'הסכימו חלקי נשאלו'),
    ('הודעות שתוכננו', f'=COUNTA({yc("B")})', '', 'שורות ביומן'),
    ('הודעות שנשלחו', f'={sent}', '', ''),
    ('ביצוע (נשלחו / תוכננו)', '=IFERROR(B13/B12,0)', '95% ומעלה', ''),
    ('שיעור קריאה', f'=IFERROR(COUNTIF({yc("H")},"כן")/B13,0)', '70% ומעלה', 'וי כחול חלקי נשלחו'),
    ('שיעור תגובה (כל תגובה)', f'=IFERROR((COUNTIF({yc("I")},"1")+COUNTIF({yc("I")},"2")+COUNTIF({yc("I")},"הסר")+COUNTIF({yc("I")},"אחר"))/B13,0)', 'בסיס בחודש הראשון', ''),
    ('שיעור "1"', f'=IFERROR(COUNTIF({yc("I")},"1")/B13,0)', 'להשוות בין נוסחים', ''),
    ('שיעור הסרה', f'=IFERROR(COUNTIF({yc("I")},"הסר")/B13,0)', 'התראה מעל 2%, עצירה מעל 5%', ''),
    ('"1" או "2" שטופלו בזמן', f'=IFERROR((COUNTIFS({yc("I")},"1",{yc("K")},"כן")+COUNTIFS({yc("I")},"2",{yc("K")},"כן"))/(COUNTIF({yc("I")},"1")+COUNTIF({yc("I")},"2")),0)', '90% ומעלה', 'עד יום עבודה. "2": באותו יום'),
    ('הועברו לסניף מתוך ההודעות', f'=COUNTIF({yc("L")},"כן")', '', ''),
]
for i, (a, b, c_, e) in enumerate(ops, start=11):
    M.cell(row=i, column=1, value=a)
    M.cell(row=i, column=2, value=b)
    M.cell(row=i, column=3, value=c_)
    M.cell(row=i, column=5, value=e)
for r in (11, 14, 15, 16, 17, 18, 19):
    M[f'B{r}'].number_format = '0.0%'
M.conditional_formatting.add('B18', FormulaRule(formula=['B18>0.05'], fill=PatternFill('solid', fgColor='F6B0B0')))
M.conditional_formatting.add('B18', FormulaRule(formula=['B18>0.02'], fill=PatternFill('solid', fgColor='FCE3B0')))
M.conditional_formatting.add('B14', FormulaRule(formula=['AND(B12>0,B14<0.85)'], fill=PatternFill('solid', fgColor='F6B0B0')))

title(23, 'ג. ביצוע לפי נציגה (מקלידים את שמות הנציגות בעמודה A)')
hdr(24, ['נציגה', 'תוכננו', 'נשלחו', 'ביצוע', 'שיעור "1"'])
for i, name in enumerate(['מיכל', 'רונית', 'נציגה 3', 'נציגה 4'], start=25):
    M.cell(row=i, column=1, value=name)
    M.cell(row=i, column=2, value=f'=COUNTIF({yc("F")},A{i})')
    M.cell(row=i, column=3, value=f'=COUNTIFS({yc("F")},A{i},{yc("G")},"כן")')
    M.cell(row=i, column=4, value=f'=IFERROR(C{i}/B{i},"–")')
    M.cell(row=i, column=5, value=f'=IFERROR(COUNTIFS({yc("F")},A{i},{yc("I")},"1")/C{i},"–")')
    M[f'D{i}'].number_format = M[f'E{i}'].number_format = '0%'

title(30, 'ד. לפי קוד הודעה: מה עובד?')
hdr(31, ['קוד הודעה', 'נשלחו', 'שיעור "1"', 'שיעור הסרה', ''])
for i, m in enumerate(MSG, start=32):
    M.cell(row=i, column=1, value=m['code'])
    M.cell(row=i, column=2, value=f'=COUNTIFS({yc("E")},A{i},{yc("G")},"כן")')
    M.cell(row=i, column=3, value=f'=IFERROR(COUNTIFS({yc("E")},A{i},{yc("I")},"1")/B{i},"–")')
    M.cell(row=i, column=4, value=f'=IFERROR(COUNTIFS({yc("E")},A{i},{yc("I")},"הסר")/B{i},"–")')
    M[f'C{i}'].number_format = M[f'D{i}'].number_format = '0%'

wb.move_sheet('מדדים', offset=-3)
wb.save(OUT)
print('נוצר:', OUT)
