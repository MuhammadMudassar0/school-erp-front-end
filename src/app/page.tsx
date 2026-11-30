import Link from 'next/link';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function Home() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Link href="/admissions">
        <Card className="transition-colors hover:border-foreground/30">
          <CardHeader>
            <CardTitle>Admissions</CardTitle>
            <CardDescription>
              Review applications, track status, and move students through the admissions pipeline.
            </CardDescription>
          </CardHeader>
        </Card>
      </Link>
      <Link href="/students">
        <Card className="transition-colors hover:border-foreground/30">
          <CardHeader>
            <CardTitle>Students</CardTitle>
            <CardDescription>
              Manage student records, promotions, graduations, and transfers.
            </CardDescription>
          </CardHeader>
        </Card>
      </Link>
    </div>
  );
}
