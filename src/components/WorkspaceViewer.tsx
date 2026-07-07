import React, { useState, useEffect } from "react";
import { FolderOpen, FileText, RefreshCw, Terminal, CheckCircle2 } from "lucide-react";

interface WorkspaceViewerProps {
  workspaceId: string;
  onClose?: () => void;
}

export default function WorkspaceViewer({ workspaceId, onClose }: WorkspaceViewerProps) {
  const [files, setFiles] = useState<string[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string>("");
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [loadingContent, setLoadingContent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFiles();
  }, [workspaceId]);

  const fetchFiles = async () => {
    setLoadingFiles(true);
    setError(null);
    try {
      const res = await fetch(`/api/workspace/${workspaceId}/files`);
      const data = await res.json();
      if (data && data.files) {
        setFiles(data.files);
        if (data.files.length > 0 && !selectedFile) {
          handleSelectFile(data.files[0]);
        }
      } else {
        setError(data.error || "Failed to load files");
      }
    } catch (e: any) {
      setError("Network error loading workspace files");
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleSelectFile = async (filePath: string) => {
    setSelectedFile(filePath);
    setLoadingContent(true);
    try {
      const res = await fetch(`/api/workspace/${workspaceId}/file?path=${encodeURIComponent(filePath)}`);
      const data = await res.json();
      if (data && data.content !== undefined) {
        setFileContent(data.content);
      } else {
        setFileContent("// Failed to load file content.");
      }
    } catch (e) {
      setFileContent("// Network error reading file.");
    } finally {
      setLoadingContent(false);
    }
  };

  // Group files by path directories for a beautiful, structured presentation
  const getFileIcon = (filename: string) => {
    if (filename.endsWith(".json")) return "JSON";
    if (filename.endsWith(".sql")) return "SQL";
    if (filename.endsWith(".md")) return "MD";
    if (filename.endsWith(".js") || filename.endsWith(".ts") || filename.endsWith(".jsx")) return "JS/TS";
    return "FILE";
  };

  return (
    <div className="bg-slate-900 text-slate-100 rounded-xl border border-slate-800 shadow-xl overflow-hidden animate-fadeIn">
      {/* Top bar */}
      <div className="bg-slate-950 border-b border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center space-x-2.5">
          <div className="bg-slate-800 p-1.5 rounded-lg text-indigo-400">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-sans font-medium text-sm text-white">Interactive Workspace Explorer</h3>
            <p className="text-[11px] font-mono text-slate-500">ID: {workspaceId}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={fetchFiles}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            title="Refresh Files"
          >
            <RefreshCw className={`h-4 w-4 ${loadingFiles ? "animate-spin" : ""}`} />
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1.5 rounded-lg transition"
            >
              Hide Explorer
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 min-h-[450px]">
        {/* Left pane: File List */}
        <div className="col-span-1 border-r border-slate-800 bg-slate-950 flex flex-col max-h-[500px] overflow-y-auto">
          <div className="px-4 py-2 text-[10px] font-mono font-medium tracking-wider text-slate-500 uppercase border-b border-slate-800">
            Files ({files.length})
          </div>
          {loadingFiles ? (
            <div className="p-4 flex flex-col justify-center items-center text-slate-500 space-y-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-slate-500"></div>
              <span className="text-xs font-mono">Scanning folder...</span>
            </div>
          ) : error ? (
            <div className="p-4 text-rose-400 text-xs font-mono text-center">{error}</div>
          ) : files.length === 0 ? (
            <div className="p-4 text-slate-600 text-xs font-mono text-center">Workspace folder is empty.</div>
          ) : (
            <div className="flex-1 py-2 divide-y divide-slate-900/40">
              {files.map((file) => {
                const isSelected = selectedFile === file;
                const extensionType = getFileIcon(file);

                return (
                  <button
                    key={file}
                    onClick={() => handleSelectFile(file)}
                    className={`w-full text-left px-4 py-2.5 flex items-center justify-between text-xs font-mono transition ${
                      isSelected ? "bg-indigo-500/10 text-white border-l-2 border-indigo-400" : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                    }`}
                  >
                    <div className="flex items-center space-x-2 overflow-hidden mr-1">
                      <FileText className={`h-3.5 w-3.5 shrink-0 ${isSelected ? "text-indigo-400" : "text-slate-500"}`} />
                      <span className="truncate">{file}</span>
                    </div>
                    <span className="text-[9px] shrink-0 font-sans px-1.5 py-0.5 rounded-md bg-slate-900 text-slate-500 border border-slate-800">
                      {extensionType}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right pane: Code Editor View */}
        <div className="col-span-3 bg-slate-900/50 flex flex-col max-h-[500px] overflow-hidden">
          <div className="px-5 py-2 border-b border-slate-800 bg-slate-950/40 flex items-center justify-between">
            <span className="text-xs font-mono text-indigo-400 truncate">
              {selectedFile ? `/${selectedFile}` : "No file selected"}
            </span>
            {selectedFile && (
              <span className="flex items-center space-x-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 font-mono">
                <CheckCircle2 className="h-3 w-3" />
                <span>AI Synced</span>
              </span>
            )}
          </div>

          <div className="flex-1 overflow-auto p-5 font-mono text-xs leading-relaxed text-slate-300">
            {loadingContent ? (
              <div className="h-full flex flex-col justify-center items-center text-slate-500 space-y-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-400"></div>
                <span className="text-xs">Reading blocks...</span>
              </div>
            ) : selectedFile ? (
              <pre className="whitespace-pre overflow-x-auto selection:bg-slate-800">
                <code>{fileContent}</code>
              </pre>
            ) : (
              <div className="h-full flex flex-col justify-center items-center text-slate-600 space-y-1 py-20">
                <Terminal className="h-8 w-8 text-slate-700" />
                <span className="text-sm">Select a workspace file to inspect generated source code</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
