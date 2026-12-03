export type ThemeMode = 'day' | 'night';

export type PaperColor = 'cream' | 'lilac' | 'grey' | 'ink-blue';

export type RibbonColor = 'black' | 'red';

export type FontSize = 'S' | 'M' | 'L';

export interface PageSettings {
  paperColor: PaperColor;
  ribbonColor: RibbonColor;
  fontSize: FontSize;
  strictMode: boolean;
}

export interface Page {
  id: string;
  title: string;
  text: string;
  createdAt: number;
  updatedAt: number;
  settings: PageSettings;
}

export const MAX_PAGE_CHARS = 3000;
export const WARNING_PAGE_CHARS = 2900;

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  paperColor: 'cream',
  ribbonColor: 'black',
  fontSize: 'M',
  strictMode: false,
};
