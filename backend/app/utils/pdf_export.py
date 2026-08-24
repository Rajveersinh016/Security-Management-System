import io
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors

def generate_visitor_pass_pdf(visitor_data: dict) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=30, bottomMargin=30)
    story = []
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontSize=20,
        leading=24,
        textColor=colors.HexColor('#1E293B'),
        alignment=1
    )

    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontSize=12,
        leading=16,
        textColor=colors.HexColor('#64748B'),
        alignment=1
    )

    story.append(Paragraph("<b>SECUREGATE PASS BADGE</b>", title_style))
    story.append(Paragraph("Official Visitor Security Pass", subtitle_style))
    story.append(Spacer(1, 15))

    data = [
        ["Pass Code:", visitor_data.get("visitor_code", "")],
        ["Visitor Name:", visitor_data.get("full_name", "")],
        ["Phone Number:", visitor_data.get("phone_number", "")],
        ["Company:", visitor_data.get("company_name", "N/A")],
        ["Host Name:", visitor_data.get("host_name", "N/A")],
        ["Purpose:", visitor_data.get("purpose", "")],
        ["Check-In Time:", str(visitor_data.get("check_in_time", ""))],
        ["Status:", visitor_data.get("status", "").upper()]
    ]

    t = Table(data, colWidths=[130, 300])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor('#F8FAFC')),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#0F172A')),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#E2E8F0')),
    ]))

    story.append(t)
    story.append(Spacer(1, 20))
    story.append(Paragraph("Please present this pass upon exit to security officer.", subtitle_style))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
