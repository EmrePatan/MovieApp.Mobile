import type { ImageSourcePropType } from 'react-native';

export const IMPORT_SOURCES = ['imdb', 'letterboxd', 'netflix', 'tvTime', 'trakt'] as const;

export type ImportSourceId = (typeof IMPORT_SOURCES)[number];

export type ImportSourceBrand =
  | {
      id: ImportSourceId;
      name: string;
      plate: string;
      mark: 'image';
      source: ImageSourcePropType;
      /** How much of the plate the raster mark should fill. */
      markScale: number;
    }
  | {
      id: ImportSourceId;
      name: string;
      plate: string;
      mark: 'svg';
      path: string;
      pathFill: string;
      markScale: number;
    };

/**
 * Brand plates for the import guide. Raster marks reuse Other Ratings assets;
 * Netflix / TV Time / Trakt use Simple Icons path marks on brand color.
 */
export const IMPORT_SOURCE_BRANDS: Record<ImportSourceId, ImportSourceBrand> = {
  imdb: {
    id: 'imdb',
    name: 'IMDb',
    // Raster already includes the yellow rounded plate.
    plate: 'transparent',
    mark: 'image',
    source: require('../../../assets/external-ratings/imdb-icon.png'),
    markScale: 1,
  },
  letterboxd: {
    id: 'letterboxd',
    name: 'Letterboxd',
    // Raster already includes the dark dots plate.
    plate: 'transparent',
    mark: 'image',
    source: require('../../../assets/external-ratings/letterboxd-icon.png'),
    markScale: 1,
  },
  netflix: {
    id: 'netflix',
    name: 'Netflix',
    plate: '#E50914',
    mark: 'svg',
    // Simple Icons Netflix (CC0 path geometry; Netflix trademark).
    path: 'M5.398 0v.006c3.028 8.556 5.37 15.175 8.348 23.596 2.344.058 4.85.398 4.854.398-2.8-7.924-5.923-16.747-8.487-24zm8.489 0v9.63L18.6 22.951c-.043-7.86-.004-15.913.002-22.95zM5.398 1.05V24c1.873-.225 2.81-.312 4.715-.398v-9.22z',
    pathFill: '#FFFFFF',
    markScale: 0.62,
  },
  tvTime: {
    id: 'tvTime',
    name: 'TV Time',
    plate: '#FFD400',
    mark: 'svg',
    path: 'M0 0v24h24V0zm4.8 4.8h14.4v4.8h-4.8v9.6H9.6V9.6H4.8Z',
    pathFill: '#141414',
    markScale: 0.7,
  },
  trakt: {
    id: 'trakt',
    name: 'Trakt',
    plate: '#6438D0',
    mark: 'svg',
    path: 'M12 24C5.385 24 0 18.615 0 12S5.385 0 12 0s12 5.385 12 12-5.385 12-12 12zm0-22.789C6.05 1.211 1.211 6.05 1.211 12S6.05 22.79 12 22.79 22.79 17.95 22.79 12 17.95 1.211 12 1.211zm-7.11 17.32c1.756 1.92 4.294 3.113 7.11 3.113 1.439 0 2.801-.313 4.027-.876l-6.697-6.68-4.44 4.443zm14.288-.067c1.541-1.71 2.484-3.99 2.484-6.466 0-3.885-2.287-7.215-5.568-8.76l-6.089 6.076 9.164 9.15h.009zm-9.877-8.429L4.227 15.09l-.679-.68 5.337-5.336 6.23-6.225c-.978-.328-2.02-.509-3.115-.509C6.663 2.337 2.337 6.663 2.337 12c0 2.172.713 4.178 1.939 5.801l5.056-5.055.359.329 7.245 7.245c.15-.082.285-.164.42-.266L9.33 12.05l-4.854 4.855-.679-.679 5.535-5.535.359.331 8.46 8.437c.135-.1.255-.215.375-.316L9.39 10.027l-.083.015-.006-.007zm3.047 1.028l-.678-.676 4.788-4.79.679.689-4.789 4.785v-.008zm4.542-6.578l-5.52 5.52-.68-.679 5.521-5.52.679.684v-.005z',
    pathFill: '#FFFFFF',
    markScale: 0.78,
  },
};
