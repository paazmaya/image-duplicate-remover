import type { DatabaseSync } from 'node:sqlite';

export type ComparisonKey = 'hash' | 'filesize';

export interface ComparisonMetrics {
  blue: number;
  green: number;
  red: number;
  total: number;
}

export interface ImageMetadata {
  filepath: string;
  hash: string;
  filesize: number;
  bitdepth: number | null;
  height: number | null;
  timestamp: number;
  uniquecolors: number | null;
  width: number | null;
}

export interface DatabaseFileRow {
  filepath: string;
  hash: string | null;
  filesize: number | null;
  bitdepth: number | null;
  height: number | null;
  timestamp: number | null;
  uniquecolors: number | null;
  width: number | null;
}

export interface MatchResult {
  primary: string;
  matches: string[];
}

export interface MatchGroups {
  [primary: string]: string[];
}

export interface Prompt {
  (question: string): Promise<string>;
  close?: () => void;
}

export interface DuplicateRemoverOptions {
  verbose?: boolean;
  dryRun?: boolean;
  database?: string | null;
  skipReading?: boolean;
  metric?: string;
  dumpJson?: string | null;
  prompt?: Prompt;
}

export interface ComparisonSummary {
  key: ComparisonKey;
  primaryFiles: number;
  removed: number;
}

export interface DuplicateRemoverSummary {
  primaryImages: number;
  secondaryImages: number;
  comparisons: ComparisonSummary[];
  removed: number;
}

export interface WorkingOptions {
  verbose: boolean;
  dryRun: boolean;
  database: string | null;
  skipReading: boolean;
  metric: string;
  dumpJson: string | null;
  prompt: Prompt;
}

export type ImageDatabase = DatabaseSync;
