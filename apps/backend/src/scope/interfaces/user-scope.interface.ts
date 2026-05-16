export interface ChainageRange {
  start: number;
  end: number;
}

export interface UserScope {
  projects: string[];
  sections: string[];
  chainageRanges: ChainageRange[];
}
