import type { ReactNode } from 'react';
import { useIsDesktopWeb } from '@/features/navigation/desktop-layout';

interface DetailDesktopColumnsProps {
  /** Overview, seasons, reviews, where to watch. */
  main: ReactNode;
  /** Short reference blocks: keywords and facts. */
  side: ReactNode;
  /** Rails: gallery, cast, similar titles. */
  wide?: ReactNode;
  /** The phone order, where the side blocks sit between the main ones. */
  phone: ReactNode;
}

/**
 * Desktop stacks every block at the full content width, so no block sits in half a
 * screen with empty space beside it. Phones keep their own block order.
 */
export function DetailDesktopColumns({ main, side, wide, phone }: DetailDesktopColumnsProps) {
  const isDesktop = useIsDesktopWeb();

  if (!isDesktop) {
    return <>{phone}</>;
  }

  return (
    <>
      {main}
      {side}
      {wide}
    </>
  );
}
