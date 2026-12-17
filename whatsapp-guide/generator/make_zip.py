"""אורז את כל התוצרים לקובץ ZIP אחד עם שמות באנגלית. הרצה: python3 make_zip.py"""
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MSG = ROOT / 'הודעות_לדוגמה'
OUT = ROOT / 'natan_whatsapp_package.zip'

FILES = {
    'guide/whatsapp_leads_guide.docx': ROOT / 'מדריך_וואטסאפ_לידים.docx',
    'guide/tracking_template.xlsx': ROOT / 'תבנית_מעקב.xlsx',
    'messages/00_explanation_for_managers.txt': MSG / '0_הסבר_למנהלים.txt',
    'messages/01_rosh_hashana.txt': MSG / '1_ראש_השנה.txt',
    'messages/01_video_chair_exercises.mp4': MSG / '1_סרטון_תרגילים_על_הכיסא.mp4',
    'messages/02a_hanukkah_text_only.txt': MSG / '2א_חנוכה_טקסט_בלבד.txt',
    'messages/02b_hanukkah_with_card.txt': MSG / '2ב_חנוכה_עם_כרטיס.txt',
    'messages/02b_card_light.png': MSG / '2ב_כרטיס_אור_קטן.png',
    'messages/03a_pesach_with_video.txt': MSG / '3א_פסח_עם_סרטון.txt',
    'messages/03a_video_pesach.mp4': MSG / '3א_סרטון_פסח.mp4',
    'messages/03b_pesach_3_tips.txt': MSG / '3ב_פסח_3_טיפים.txt',
    'messages/04a_purim_with_video.txt': MSG / '4א_פורים_עם_סרטון.txt',
    'messages/04a_video_purim.mp4': MSG / '4א_סרטון_פורים.mp4',
    'messages/04b_purim_3_tips.txt': MSG / '4ב_פורים_3_טיפים.txt',
}
for png in sorted((ROOT / 'cards').glob('*.png')):
    FILES[f'cards/{png.name}'] = png

README = """חבילת הודעות וואטסאפ – נתן

guide/whatsapp_leads_guide.docx   המדריך המלא (Word)
guide/tracking_template.xlsx      תבנית המעקב לפיילוט (Excel)

messages/   הודעות לדוגמה. כל קובץ txt הוא הודעה אחת שמעתיקים כמו שהיא.
            קובץ מדיה עם אותו מספר נשלח מיד אחרי ההודעה:
  00  הסבר למנהלים
  01  ראש השנה                + 01_video_chair_exercises.mp4
  02a חנוכה – טקסט בלבד
  02b חנוכה עם כרטיס          + 02b_card_light.png
  03a פסח עם סרטון            + 03a_video_pesach.mp4
  03b פסח – 3 טיפים בטקסט
  04a פורים עם סרטון          + 04a_video_purim.mp4
  04b פורים – 3 טיפים בטקסט

cards/      כל כרטיסי התמונה לדוגמה (1080x1350)
"""

with zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('README.txt', '\ufeff' + README)
    for name, src in FILES.items():
        if src.suffix == '.txt':
            z.writestr(name, '\ufeff' + src.read_text(encoding='utf-8'))
        else:
            z.write(src, name)
print('נוצר:', OUT, f'({OUT.stat().st_size // 1024} KB)')
