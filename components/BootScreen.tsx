// Η οθόνη που φαίνεται όσο ανοίγει η εφαρμογή: τα χρώματα του λογότυπου σε όλη την οθόνη.
// Με onlyInApp μένει κρυφή από τους browsers (βλ. BOOT_SCRIPT).
export function BootScreen({ onlyInApp = false, leaving = false }: { onlyInApp?: boolean; leaving?: boolean }) {
  return (
    <div className={`boot ${onlyInApp ? 'boot-app-only' : ''} ${leaving ? 'boot-leaving' : ''}`} role="status" aria-label="Φόρτωση">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/boot-logo.webp" alt="" width={600} height={600} className="boot-mark" />
      <p className="boot-name">Συνεπιμέλεια</p>
    </div>
  );
}

// Τρέχει πριν ζωγραφιστεί η σελίδα. Σημειώνει ότι είμαστε μέσα στην εφαρμογή (data-app)
// και ότι είναι η πρώτη σελίδα του ανοίγματος (data-first), όπου το λογότυπο «μεγαλώνει».
export const BOOT_SCRIPT = `(function(){try{if(window.androidBridge||(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform())){var d=document.documentElement;d.setAttribute('data-app','');if(!sessionStorage.getItem('boot')){sessionStorage.setItem('boot','1');d.setAttribute('data-first','')}}}catch(e){}})()`;
