import React, { useRef } from 'react';
import { AlertCircle, CheckCircle2, Database, FileUp, Loader2 } from 'lucide-react';
import { DatasetProvenance } from '../types/astrion';

interface DatasetLoaderBannerProps {
  provenance: DatasetProvenance;
  onUploadFile: (file: File) => void;
  compact?: boolean;
}

export const DatasetLoaderBanner: React.FC<DatasetLoaderBannerProps> = ({
  provenance,
  onUploadFile,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  const isLoading = provenance.importStatus === 'loading';
  const isLoaded = provenance.importStatus === 'loaded';
  const isError = provenance.importStatus === 'error';

  return (
    <div
      className={`rounded-xl border p-4 backdrop-blur-md transition-colors ${
        isError
          ? 'border-rose-500/40 bg-rose-950/20'
          : isLoaded
            ? 'border-emerald-500/30 bg-emerald-950/15'
            : 'border-cyan-500/30 bg-[#0b1329]/85'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          {isLoading ? (
            <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-cyan-400" />
          ) : isError ? (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          ) : isLoaded ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <Database className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
          )}

          <div>
            <p className="text-xs font-semibold text-slate-100">
              {isLoading
                ? 'Parsing original NEO CSV and computing byte-level SHA-256...'
                : isLoaded
                  ? `Original CSV loaded: ${provenance.fileName}`
                  : isError
                    ? 'Failed to load original CSV'
                    : 'Original project dataset (`neo (3).csv`) not yet loaded in browser'}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">
              {isError
                ? provenance.errorMessage
                : isLoaded
                  ? `${provenance.totalObservations?.toLocaleString('en-US')} observations · ${provenance.uniqueAsteroidCount?.toLocaleString('en-US')} unique asteroid IDs · ${provenance.conflictingIdCount ?? 0} conflicting IDs`
                  : compact
                    ? 'Load `neo (3).csv` from your machine (or stage it in `public/data/neo (3).csv`) to browse actual records without modifying the source file.'
                    : 'To inspect real records, search all 27,423 unique asteroid IDs, and verify the raw SHA-256 checksum from file bytes, load `neo (3).csv` directly or stage it under `public/data/neo (3).csv`.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3.5 py-2 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/25 disabled:opacity-50"
        >
          <FileUp className="h-3.5 w-3.5" />
          {isLoaded ? 'Reload CSV' : 'Load neo (3).csv'}
        </button>
      </div>
    </div>
  );
};
