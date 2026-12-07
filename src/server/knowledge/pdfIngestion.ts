import { PDFParse } from 'pdf-parse';

export interface ExtractedPdfPage {
  pageNumber: number;
  text: string;
}

export interface PdfExtractionResult {
  pages: ExtractedPdfPage[];
  totalPages: number;
  warnings: string[];
}

export async function extractPdfText(buffer: Buffer): Promise<PdfExtractionResult> {
  if (!Buffer.isBuffer(buffer) || buffer.length < 8 || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    throw new Error('The uploaded file is not a valid PDF document');
  }
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    const pages = result.pages
      .map((page) => ({
        pageNumber: page.num,
        text: page.text.replace(/\0/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim(),
      }))
      .filter((page) => page.text.length >= 40);
    const totalPages = result.pages.length;
    const warnings: string[] = [];
    if (pages.length < totalPages) {
      warnings.push(`${totalPages - pages.length} page(s) contained insufficient extractable text and may require OCR.`);
    }
    if (pages.length === 0) {
      throw new Error('No extractable text was found. Scanned PDFs require OCR before ingestion.');
    }
    return { pages, totalPages, warnings };
  } finally {
    await parser.destroy();
  }
}

