import { NextResponse } from 'next/server';
import { getCampOutPhotos } from '../../../lib/campout';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ photos: getCampOutPhotos() }, {
    headers: { 'Cache-Control': 'no-store' },
  });
}
