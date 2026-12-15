import { useEffect, useState, type ComponentProps } from 'react';
import { ResponsiveContainer } from 'recharts';

// Recharts needs measured dimensions. The parent reserves space in the static page.
export default function ChartContainer({ children }: Pick<ComponentProps<typeof ResponsiveContainer>, 'children'>) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer> : null;
}
