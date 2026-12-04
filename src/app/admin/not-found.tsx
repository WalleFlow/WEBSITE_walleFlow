import Link from 'next/link';
import { adminMessages } from '@/lib/admin/messages';

export default function AdminNotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
      <p className="text-[1.25rem] font-bold">{adminMessages.common.empty}</p>
      <Link href="/admin" className="font-bold text-forest underline">
        {adminMessages.nav.home}
      </Link>
    </main>
  );
}
