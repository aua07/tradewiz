import AuthRequired from '@/components/auth-required';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AuthRequired>{children}</AuthRequired>;
}