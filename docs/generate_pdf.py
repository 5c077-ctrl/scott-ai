from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, ListFlowable, ListItem
from reportlab.lib import colors
from pathlib import Path

source = Path(r"c:\Users\SCOTT YANN\Desktop\AI-Chatbot-Sim\docs\Scott-AI-Sim-Guide.md")
out = Path(r"c:\Users\SCOTT YANN\Desktop\AI-Chatbot-Sim\docs\Scott-AI-Sim-Guide.pdf")

text = source.read_text(encoding="utf-8")
lines = text.splitlines()

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='TitleStyle', parent=styles['Title'], alignment=TA_CENTER, spaceAfter=18, textColor=colors.HexColor('#2b3a55')))
styles.add(ParagraphStyle(name='HeadingStyle', parent=styles['Heading2'], spaceBefore=12, spaceAfter=8, textColor=colors.HexColor('#2b3a55')))
styles.add(ParagraphStyle(name='BodyStyle', parent=styles['BodyText'], fontSize=10, leading=14, spaceAfter=6))
styles.add(ParagraphStyle(name='CodeStyle', parent=styles['Code'], fontName='Courier', fontSize=9, backColor=colors.HexColor('#f3f5f9'), padding=6))

story = []

for line in lines:
    if not line.strip():
        story.append(Spacer(1, 6))
        continue
    if line.startswith('# '):
        story.append(Paragraph(line[2:], styles['TitleStyle']))
    elif line.startswith('## '):
        story.append(Paragraph(line[3:], styles['HeadingStyle']))
    elif line.startswith('### '):
        story.append(Paragraph(line[4:], styles['HeadingStyle']))
    elif line.startswith('- '):
        story.append(Paragraph(f"• {line[2:]}", styles['BodyStyle']))
    elif line.startswith('```'):
        continue
    else:
        story.append(Paragraph(line, styles['BodyStyle']))


doc = SimpleDocTemplate(str(out), pagesize=letter, rightMargin=54, leftMargin=54, topMargin=54, bottomMargin=54)
doc.build(story)
print(f"PDF created at {out}")
