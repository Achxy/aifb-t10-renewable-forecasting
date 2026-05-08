# Design Quality
- Avoid "slop" UI patterns - use proper charting libraries (@nivo) instead of manual SVG implementations. Confidence: 0.90
- Avoid "slop" color palettes - use distinctive, domain-appropriate earth tones instead of generic eco-green/blue-purple AI clichés. Confidence: 0.80
- Do not include placeholder/static content (like hackathon metadata) in product demos. Confidence: 0.90
- Use real embedded tools (iframes, canvas, proper chart libraries) rather than fake/hacky visualizations. Confidence: 0.85

# Deliverables
- Generate pitch decks as PDF instead of PPTX. Confidence: 0.85
- Ensure no text overlap or clipping issues in generated documents. Confidence: 0.85
- Use Python PDF libraries (reportlab, weasyprint, fpdf2) for PDF generation when libreoffice is unavailable. Confidence: 0.70
- When using weasyprint for PDF generation, use standard page sizes (A4, letter) instead of custom dimensions to avoid content clipping. Confidence: 0.75
- Use proper templates (e.g., Typst, LaTeX, Jinja2-backed HTML) for PDF generation instead of ad-hoc inline CSS/HTML construction. Confidence: 0.80

# Communication Style
- Do not ask for confirmation when user has already given clear direction - just execute. Confidence: 0.80
- When user gives feedback on a just-completed task, stay in that task's context rather than jumping to a different subsystem. Confidence: 0.70
