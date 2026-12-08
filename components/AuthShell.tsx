import { PHOTOS } from '@/lib/photos';
import { Logo } from './Logo';
import { PhotoBackdrop } from './PhotoBackdrop';

// Κοινό περίβλημα για σύνδεση και εγγραφή: φωτογραφία πίσω, φόρμα σε κάρτα.
export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen flex-col items-center bg-brand-950 px-4 py-8 lg:items-start lg:justify-center lg:px-[8vw]">
      <PhotoBackdrop
        src={PHOTOS.auth}
        position="object-[64%_center]"
        veil="bg-gradient-to-br from-brand-950/90 via-brand-900/60 to-brand-800/25"
        eager
      />

      <div className="relative w-full max-w-md rounded-[2rem] bg-white p-6 shadow-[0_40px_80px_-30px_rgb(6_9_30/0.8)] sm:p-9">
        <Logo />
        <div className="mt-8 space-y-6">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          {children}
        </div>
      </div>

      <p className="relative mt-8 max-w-md text-center text-lg font-bold text-white lg:absolute lg:right-12 lg:bottom-10 lg:mt-0 lg:max-w-xs lg:text-right">
        Το πρόγραμμα του παιδιού, κοινό και για τους δύο γονείς.
      </p>
    </main>
  );
}
