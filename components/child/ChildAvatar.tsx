// Φωτογραφία του παιδιού σε κύκλο. Χωρίς φωτογραφία, το αρχικό του ονόματος.
export function ChildAvatar({ name, url, size = 64 }: { name: string; url: string | null; size?: number }) {
  return (
    <span
      className="flex flex-none items-center justify-center overflow-hidden rounded-full border-[3px] border-sage-300 bg-sage-100 font-bold text-ink"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- προσωρινός σύνδεσμος
        <img src={url} alt={`Φωτογραφία: ${name}`} className="h-full w-full object-cover" />
      ) : (
        <span aria-hidden="true">{name.trim().charAt(0).toLocaleUpperCase('el-GR')}</span>
      )}
    </span>
  );
}
