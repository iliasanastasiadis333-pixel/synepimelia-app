import { AppOnly } from '@/components/AppOnly';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AppOnly>{children}</AppOnly>;
}
