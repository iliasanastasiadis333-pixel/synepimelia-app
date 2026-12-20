// Σύμφωνα με τον οδηγό του Next.js «preventing flash before hydration»: ο server στέλνει
// κανονικό script, και το React στον browser δεν παραπονιέται γι' αυτό.
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
