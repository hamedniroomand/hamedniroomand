import { CV_PATH, RESUME_PATH } from '#shared/cv/panel-target';
import { PDF_FILE } from '#shared/pdf';

export interface ResumeFormat {
  id: string;
  label: string;
  to: string;
  /** The file name for a download. Without it the link opens in the browser. */
  download?: string;
  /** A page of the app. The other formats are files that the server sends. */
  page?: boolean;
}

/** One résumé, six formats, one content source. */
export const RESUME_FORMATS: ResumeFormat[] = [
  { id: 'html', label: 'HTML', to: CV_PATH, page: true },
  { id: 'pdf', label: 'PDF', to: `/${PDF_FILE}`, download: PDF_FILE },
  { id: 'json', label: 'JSON', to: '/api/cv' },
  { id: 'md', label: 'Markdown', to: '/llms-full.txt' },
  { id: 'txt', label: 'Text', to: '/cv.txt' },
  { id: 'tty', label: 'Terminal', to: RESUME_PATH, page: true },
];

/** The addresses that an agent reads instead of the pages. */
export const AGENT_ENDPOINTS = {
  mcp: '/mcp',
  llms: '/llms.txt',
  text: '/cv.txt',
  json: '/api/cv',
} as const;
