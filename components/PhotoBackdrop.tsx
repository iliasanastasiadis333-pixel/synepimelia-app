import Image from 'next/image';

// Φωτογραφία που γεμίζει τον γονικό της (ο γονιός πρέπει να είναι relative).
// Το veil είναι προαιρετικό χρωματικό πέπλο, ώστε να διαβάζεται κείμενο από πάνω.
export function PhotoBackdrop({
  src,
  veil,
  position = 'object-center',
  sizes = '100vw',
  eager = false,
  drift = false,
}: {
  src: string;
  veil?: string;
  position?: string;
  sizes?: string;
  eager?: boolean;
  drift?: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <Image
        src={src}
        alt=""
        fill
        sizes={sizes}
        loading={eager ? 'eager' : 'lazy'}
        className={`object-cover ${position} ${drift ? 'animate-drift' : ''}`}
      />
      {veil && <div className={`absolute inset-0 ${veil}`} />}
    </div>
  );
}
