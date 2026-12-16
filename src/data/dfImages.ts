export interface DfImageMeta {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  focalDesktop?: string;
  focalMobile?: string;
  alt: string;
}

// Legacy AI-stock assets removed per DF. Identity v1.1.
// Future approved photography populates this registry cleanly with explicit URLs.
export const DF_MEDIA_CATALOG: Record<string, DfImageMeta> = {};
