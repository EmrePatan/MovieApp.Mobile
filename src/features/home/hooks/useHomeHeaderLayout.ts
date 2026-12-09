import { useMemo } from 'react';
import {  } from 'react-native';
import { useLayoutWindow } from '@/features/navigation/desktop-layout';
import { getHomeHeaderLayout } from '../utils/home-header-layout';

export function useHomeHeaderLayout() {
  const { width } = useLayoutWindow();

  return useMemo(() => getHomeHeaderLayout(width), [width]);
}
