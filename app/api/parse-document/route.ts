import { NextRequest, NextResponse } from 'next/server';
import * as XLSX from 'xlsx';
import mammoth from 'mammoth';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const fileName = file.name || 'document';
    const ext = fileName.split('.').pop()?.toLowerCase() || '';
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let extractedText = '';
    const metadata: {
      sheetsCount?: number;
      paragraphsCount?: number;
      wordCount?: number;
      sheetNames?: string[];
    } = {};

    if (ext === 'docx' || ext === 'doc') {
      // Parse Word document via mammoth
      const result = await mammoth.extractRawText({ buffer });
      extractedText = result.value || '';
      metadata.wordCount = extractedText.split(/\s+/).filter(Boolean).length;
      metadata.paragraphsCount = extractedText.split(/\n\s*\n/).filter(Boolean).length;
    } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
      // Parse Excel spreadsheet via XLSX
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      metadata.sheetsCount = workbook.SheetNames.length;
      metadata.sheetNames = workbook.SheetNames;

      const sheetsTextArr: string[] = [];
      for (const sheetName of workbook.SheetNames) {
        const worksheet = workbook.Sheets[sheetName];
        if (!worksheet) continue;

        // Convert sheet to clean tab/comma delimited text or json rows
        const csv = XLSX.utils.sheet_to_csv(worksheet, { blankrows: false });
        if (csv.trim()) {
          sheetsTextArr.push(
            `### Sheet: ${sheetName}\n${csv.trim()}`
          );
        }
      }

      extractedText = sheetsTextArr.join('\n\n');
      metadata.wordCount = extractedText.split(/\s+/).filter(Boolean).length;
    } else if (ext === 'md' || ext === 'markdown' || ext === 'txt' || ext === 'json') {
      // Parse plain text or markdown
      extractedText = buffer.toString('utf-8');
      metadata.wordCount = extractedText.split(/\s+/).filter(Boolean).length;
      metadata.paragraphsCount = extractedText.split(/\n\s*\n/).filter(Boolean).length;
    } else {
      return NextResponse.json(
        { error: `Unsupported file format ".${ext}". Please upload .md, .docx, .xlsx, .xls, or .txt.` },
        { status: 400 }
      );
    }

    if (!extractedText.trim()) {
      return NextResponse.json(
        { error: `The uploaded document "${fileName}" appears to be empty or contains no readable text.` },
        { status: 422 }
      );
    }

    return NextResponse.json({
      success: true,
      fileName,
      fileSize: file.size,
      fileType: ext,
      text: extractedText.trim(),
      metadata,
    });
  } catch (err: any) {
    console.error('Document parsing server error:', err);
    return NextResponse.json(
      { error: err.message || 'Failed to parse uploaded document.' },
      { status: 500 }
    );
  }
}
