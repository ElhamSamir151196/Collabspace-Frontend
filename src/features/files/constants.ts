// Upload limits, same as the backend (config/collabspace.php `files` and App\Enums\FileType).
// The backend validates again; these only give an early, clear message.

export const MAX_FILES_PER_UPLOAD = 10
export const MAX_FILE_SIZE_MB = 20

export const ALLOWED_EXTENSIONS = [
  // image
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  // document
  'pdf',
  'doc',
  'docx',
  'txt',
  'md',
  'rtf',
  // spreadsheet
  'xls',
  'xlsx',
  'csv',
  // presentation
  'ppt',
  'pptx',
  // design
  'fig',
  'psd',
  'ai',
  'xd',
  // code
  'sql',
  'json',
  'js',
  'jsx',
  'ts',
  'tsx',
  'css',
  'xml',
  'yml',
  'yaml',
  // archive
  'zip',
  'rar',
  '7z',
] as const
