export interface Reporter {
  error: (report: ErrorReport) => void;
  progress: (report: ProgressReport) => void;
  warning: (report: WarningReport) => void;
}

export interface ErrorReport {
  error: Error;
  filePath: string;
}

export interface ProgressReport {
  albums?: number;
  files?: number;
  photoFolders?: number;
}

export interface WarningReport {
  message: string;
}
