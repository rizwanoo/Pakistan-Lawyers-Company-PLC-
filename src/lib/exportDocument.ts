import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { saveAs } from 'file-saver';
import type { LegalDocumentRecord } from '../types/plc';

export async function exportLegalDocx(docRecord: LegalDocumentRecord): Promise<void> {
  const isUrdu = docRecord.language === 'ur';
  const fontFamily = isUrdu ? 'Noto Nastaliq Urdu' : 'Georgia';
  const lines = docRecord.content.split(/\r?\n/);

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: isUrdu,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: isUrdu
            ? 'پاکستان لائرز کمپنی (PLC) — سیالکوٹ، پاکستان'
            : 'PAKISTAN LAWYERS COMPANY (PLC) — SIALKOT, PAKISTAN',
          bold: true,
          size: 26,
          color: '064D2C',
          font: fontFamily,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: false,
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: 'AI-GENERATED WORKING DRAFT — SUBJECT TO ADVOCATE REVIEW AND APPROVAL',
          bold: true,
          size: 16,
          color: '8A5A12',
          font: 'Arial',
        }),
      ],
    }),
    new Paragraph({
      alignment: isUrdu ? AlignmentType.RIGHT : AlignmentType.LEFT,
      bidirectional: isUrdu,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 140 },
      children: [
        new TextRun({
          text: docRecord.title,
          bold: true,
          size: isUrdu ? 28 : 26,
          font: fontFamily,
        }),
      ],
    }),
    new Paragraph({
      alignment: isUrdu ? AlignmentType.RIGHT : AlignmentType.LEFT,
      bidirectional: isUrdu,
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: `Case: ${docRecord.caseNumber || '—'}  |  Client: ${docRecord.clientName || '—'}  |  Type: ${docRecord.documentType}  |  Version: v${docRecord.versionNumber}  |  Status: ${docRecord.status}`,
          size: 18,
          color: '4A5550',
          font: 'Arial',
        }),
      ],
    }),
  ];

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      children.push(new Paragraph({ text: '', spacing: { after: 80 } }));
      continue;
    }
    const isHeading =
      line.length < 90 &&
      (line === line.toUpperCase() ||
        line.endsWith(':') ||
        line.startsWith('IN THE ') ||
        line.startsWith('BEFORE ') ||
        line.startsWith('PRAYER') ||
        line.startsWith('VERIFICATION') ||
        line.startsWith('بعدالت') ||
        line.startsWith('استدعا'));

    children.push(
      new Paragraph({
        alignment: isUrdu ? AlignmentType.RIGHT : AlignmentType.BOTH,
        bidirectional: isUrdu,
        spacing: { after: isHeading ? 120 : 100, line: isUrdu ? 420 : 300 },
        children: [
          new TextRun({
            text: line,
            bold: isHeading,
            size: isUrdu ? 24 : 22,
            font: fontFamily,
            rightToLeft: isUrdu,
          }),
        ],
      })
    );
  }

  const wordDoc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 1080,
              right: 1080,
              bottom: 1080,
              left: 1080,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(wordDoc);
  const safeName = docRecord.title.replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_').slice(0, 60) || 'PLC_Document';
  saveAs(blob, `${safeName}_v${docRecord.versionNumber}.docx`);
}

export function printLegalDocument(docRecord: LegalDocumentRecord): void {
  const isUrdu = docRecord.language === 'ur';
  const win = window.open('', '_blank', 'width=900,height=760');
  if (!win) {
    // Fallback to in-page window.print() if popups are blocked inside iframe
    window.print();
    return;
  }

  const escaped = docRecord.content
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  win.document.write(`<!doctype html>
<html lang="${isUrdu ? 'ur' : 'en'}" dir="${isUrdu ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${docRecord.title.replace(/</g, '&lt;')}</title>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: A4; margin: 18mm 18mm 20mm 18mm; }
    body {
      font-family: ${isUrdu ? '"Noto Nastaliq Urdu", serif' : 'Georgia, "Times New Roman", serif'};
      color: #111;
      line-height: ${isUrdu ? '2.4' : '1.65'};
      font-size: ${isUrdu ? '14pt' : '11.5pt'};
      direction: ${isUrdu ? 'rtl' : 'ltr'};
      margin: 0;
    }
    .header {
      text-align: center;
      border-bottom: 2px solid #064D2C;
      padding-bottom: 10px;
      margin-bottom: 16px;
      direction: ltr;
    }
    .brand { font-size: 14pt; font-weight: bold; color: #064D2C; letter-spacing: 0.04em; }
    .notice {
      font-family: Arial, sans-serif;
      font-size: 8.5pt;
      font-weight: bold;
      color: #7c4a03;
      background: #fdf6e7;
      border: 1px solid #d4b472;
      padding: 6px 10px;
      margin: 12px 0 18px;
      text-align: center;
      direction: ltr;
    }
    .meta {
      font-family: Arial, sans-serif;
      font-size: 9pt;
      color: #444;
      margin-bottom: 18px;
      direction: ltr;
    }
    pre {
      white-space: pre-wrap;
      word-wrap: break-word;
      font-family: inherit;
      margin: 0;
      text-align: ${isUrdu ? 'right' : 'justify'};
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">PAKISTAN LAWYERS COMPANY (PLC) — SIALKOT, PAKISTAN</div>
    <div style="font-size:9pt;color:#555;margin-top:3px;">${docRecord.documentType}</div>
  </div>
  <div class="notice">AI-GENERATED WORKING DRAFT — SUBJECT TO ADVOCATE REVIEW AND APPROVAL</div>
  <div class="meta">
    <strong>Title:</strong> ${docRecord.title.replace(/</g, '&lt;')} &nbsp;|&nbsp;
    <strong>Case No:</strong> ${docRecord.caseNumber || '—'} &nbsp;|&nbsp;
    <strong>Client:</strong> ${docRecord.clientName || '—'} &nbsp;|&nbsp;
    <strong>Version:</strong> v${docRecord.versionNumber} &nbsp;|&nbsp;
    <strong>Status:</strong> ${docRecord.status}
  </div>
  <pre>${escaped}</pre>
</body>
</html>`);
  win.document.close();
  setTimeout(() => {
    win.focus();
    win.print();
  }, 600);
}
