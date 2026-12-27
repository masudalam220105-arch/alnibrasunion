import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';

const TEMPLATE_RELATIVE_PATH = '/assets/aistudio/Gemini_Generated_Image_2b57e423f868f34f_28c72c1b.png';

export async function GET() {
  try {
    const absPath = path.join(
      process.cwd(),
      'public',
      'assets',
      'aistudio',
      'Gemini_Generated_Image_2b57e423f868f34f_28c72c1b.png'
    );
    const available = fs.existsSync(absPath);
    return NextResponse.json(
      { available, url: available ? TEMPLATE_RELATIVE_PATH : null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json({ available: false, url: null }, { status: 200 });
  }
}
