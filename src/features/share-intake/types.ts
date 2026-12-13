export type ResolveLinkStatus = 'matched' | 'candidates' | 'notFound' | 'unsupported';

export type ResolvedLinkConfidence = 'exact' | 'high' | 'low';

export interface ResolvedLinkCandidate {
  kind: 'movie' | 'tv';
  /** Catalog id, for the detail page and watchlists. */
  id: string;
  title: string;
  year: number | null;
  posterPath: string | null;
  confidence: ResolvedLinkConfidence;
}

export interface ResolveLinkResponse {
  status: ResolveLinkStatus;
  source: string | null;
  /** The title read from the text, to start a search with when nothing matched. */
  query: string | null;
  candidates: ResolvedLinkCandidate[];
}
