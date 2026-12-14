import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import type { AuditResult } from '../../types/seo.ts';

function sanitizeWinAnsi(text: string): string {
  // Standard PDF Helvetica fonts use WinAnsi encoding; replace unsupported characters safely
  return text.replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '?');
}

function wrapLines(text: string, maxChars: number): string[] {
  const clean = sanitizeWinAnsi(text.replace(/\s+/g, ' ').trim());
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if ((current + ' ' + word).trim().length <= maxChars) {
      current = (current + ' ' + word).trim();
    } else {
      if (current) lines.push(current);
      if (word.length > maxChars) {
        lines.push(word.slice(0, maxChars - 3) + '...');
        current = '';
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function generateAuditPdfBytes(audit: AuditResult): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`naviseo.org Audit Report - ${sanitizeWinAnsi(audit.finalUrl)}`);
  pdfDoc.setAuthor('Naveed Afzal - naviseo.org');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 46;
  const contentWidth = pageWidth - margin * 2;

  const navy = rgb(61 / 255, 37 / 255, 22 / 255); // Chocolate espresso
  const blue = rgb(146 / 255, 64 / 255, 14 / 255); // Burnished bronze
  const slate = rgb(107 / 255, 68 / 255, 42 / 255); // Cocoa
  const lightBorder = rgb(214 / 255, 199 / 255, 178 / 255); // Champagne border
  const surfaceBg = rgb(250 / 255, 245 / 255, 236 / 255); // Champagne cream
  const green = rgb(22 / 255, 163 / 255, 74 / 255);
  const amber = rgb(217 / 255, 119 / 255, 6 / 255);
  const red = rgb(220 / 255, 38 / 255, 38 / 255);

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const ensureSpace = (needed: number) => {
    if (y - needed < margin) {
      page = pdfDoc.addPage([pageWidth, pageHeight]);
      y = pageHeight - margin;
    }
  };

  // Header band
  page.drawRectangle({
    x: 0,
    y: pageHeight - 92,
    width: pageWidth,
    height: 92,
    color: navy,
  });

  page.drawText('NAVISEO.ORG', {
    x: margin,
    y: pageHeight - 38,
    size: 11,
    font: fontBold,
    color: rgb(243 / 255, 234 / 255, 217 / 255),
  });
  page.drawText('Technical & On-Page SEO Audit Report', {
    x: margin,
    y: pageHeight - 62,
    size: 18,
    font: fontBold,
    color: rgb(1, 1, 1),
  });

  y = pageHeight - 118;

  // Target metadata
  page.drawText(`Audited URL: ${sanitizeWinAnsi(audit.finalUrl).slice(0, 74)}`, {
    x: margin,
    y,
    size: 10,
    font: fontBold,
    color: navy,
  });
  y -= 16;
  page.drawText(`Audit Date: ${new Date(audit.auditedAt).toUTCString()}   |   HTTP ${audit.metrics.httpStatus}   |   ${audit.metrics.responseTimeMs} ms`, {
    x: margin,
    y,
    size: 9,
    font: fontRegular,
    color: slate,
  });
  y -= 26;

  // Overall score summary box
  page.drawRectangle({
    x: margin,
    y: y - 72,
    width: contentWidth,
    height: 72,
    color: surfaceBg,
    borderColor: lightBorder,
    borderWidth: 1,
  });

  const scoreColor = audit.overallScore >= 80 ? green : audit.overallScore >= 55 ? amber : red;
  page.drawText(`${audit.overallScore}`, {
    x: margin + 18,
    y: y - 46,
    size: 32,
    font: fontBold,
    color: scoreColor,
  });
  page.drawText('/ 100', {
    x: margin + 62,
    y: y - 46,
    size: 12,
    font: fontRegular,
    color: slate,
  });
  page.drawText('Overall SEO Health Score', {
    x: margin + 118,
    y: y - 28,
    size: 12,
    font: fontBold,
    color: navy,
  });
  page.drawText(
    `Passed: ${audit.summary.passedCount}   |   Partial: ${audit.summary.partialCount}   |   Failed: ${audit.summary.failedCount}   |   Unverified: ${audit.summary.unverifiedCount}`,
    {
      x: margin + 118,
      y: y - 48,
      size: 9.5,
      font: fontRegular,
      color: slate,
    }
  );
  y -= 94;

  // Category scores
  page.drawText('Category Breakdown', {
    x: margin,
    y,
    size: 13,
    font: fontBold,
    color: navy,
  });
  y -= 18;

  for (const cat of audit.categories) {
    ensureSpace(24);
    const label = `${cat.name} (${cat.weightPercentage}% weight)`;
    const val = cat.score !== null ? `${cat.score} / 100` : 'Unverified';
    page.drawText(sanitizeWinAnsi(label), {
      x: margin,
      y,
      size: 10,
      font: fontBold,
      color: navy,
    });
    page.drawText(val, {
      x: pageWidth - margin - 60,
      y,
      size: 10,
      font: fontBold,
      color: blue,
    });
    y -= 18;
  }

  y -= 12;

  // Key Page Snapshot
  ensureSpace(90);
  page.drawText('Page Snapshot', {
    x: margin,
    y,
    size: 13,
    font: fontBold,
    color: navy,
  });
  y -= 18;

  const snapshotLines = [
    `Title (${audit.metrics.titleLength} chars): ${audit.metrics.title ?? 'Missing'}`,
    `Meta Description (${audit.metrics.metaDescriptionLength} chars): ${audit.metrics.metaDescription ?? 'Missing'}`,
    `Headings: H1 (${audit.metrics.h1Count}), H2 (${audit.metrics.h2Count}), H3 (${audit.metrics.h3Count})`,
    `Images: ${audit.metrics.totalImages} total (${audit.metrics.missingAltCount} missing alt)`,
    `Links: ${audit.metrics.internalLinksCount} internal, ${audit.metrics.externalLinksCount} external, ${audit.metrics.confirmedBrokenLinksCount} confirmed broken`,
    `Word Count: ${audit.metrics.wordCount} words | HTTPS: ${audit.metrics.isHttps ? 'Yes' : 'No'} | Language: ${audit.metrics.htmlLang ?? 'Not set'}`,
  ];

  for (const rawLine of snapshotLines) {
    for (const line of wrapLines(rawLine, 88)) {
      ensureSpace(14);
      page.drawText(line, { x: margin, y, size: 9, font: fontRegular, color: slate });
      y -= 13;
    }
  }

  y -= 16;

  // Detailed Findings & Recommendations
  ensureSpace(40);
  page.drawText('Detailed Audit Findings & Recommendations', {
    x: margin,
    y,
    size: 13,
    font: fontBold,
    color: navy,
  });
  y -= 20;

  for (const issue of audit.issues) {
    const descLines = wrapLines(issue.description, 88);
    const fixLines = wrapLines(`How to fix: ${issue.howToFix}`, 88);
    const blockHeight = 22 + (descLines.length + fixLines.length) * 12 + 12;
    ensureSpace(blockHeight);

    const tagColor =
      issue.status === 'pass'
        ? green
        : issue.severity === 'critical'
          ? red
          : issue.severity === 'warning'
            ? amber
            : slate;

    const statusTag = issue.status === 'pass' ? '[PASS]' : `[${issue.severity.toUpperCase()}]`;
    page.drawText(`${statusTag} ${sanitizeWinAnsi(issue.title).slice(0, 72)}`, {
      x: margin,
      y,
      size: 10,
      font: fontBold,
      color: tagColor,
    });
    y -= 14;

    for (const l of descLines) {
      page.drawText(l, { x: margin + 8, y, size: 8.8, font: fontRegular, color: navy });
      y -= 12;
    }
    for (const l of fixLines) {
      page.drawText(l, { x: margin + 8, y, size: 8.8, font: fontRegular, color: slate });
      y -= 12;
    }
    y -= 10;
  }

  // Disclaimer footer
  ensureSpace(36);
  y -= 8;
  page.drawLine({
    start: { x: margin, y },
    end: { x: pageWidth - margin, y },
    thickness: 0.5,
    color: lightBorder,
  });
  y -= 14;
  for (const l of wrapLines(audit.disclaimer, 92)) {
    page.drawText(l, { x: margin, y, size: 8, font: fontRegular, color: slate });
    y -= 11;
  }

  return pdfDoc.save();
}
