"use client";

import { Editor } from "@monaco-editor/react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface CodeEditorProps {
  code: string;
  language: string;
  onCodeChange: (code: string) => void;
  onLanguageChange: (language: string) => void;
  readOnly?: boolean;
  height?: string;
}

const LANGUAGES = [
  { value: "java",       label: "Java",       monacoLang: "java" },
  { value: "python",     label: "Python",     monacoLang: "python" },
  { value: "cpp",        label: "C++",        monacoLang: "cpp" },
  { value: "c",          label: "C",          monacoLang: "c" },
  { value: "javascript", label: "JavaScript", monacoLang: "javascript" },
  { value: "typescript", label: "TypeScript", monacoLang: "typescript" },
  { value: "go",         label: "Go",         monacoLang: "go" },
  { value: "rust",       label: "Rust",       monacoLang: "rust" },
];

export function CodeEditor({
  code,
  language,
  onCodeChange,
  onLanguageChange,
  readOnly = false,
  height = "420px",
}: CodeEditorProps) {
  const selectedLang = LANGUAGES.find((l) => l.value === language) ?? LANGUAGES[0];

  return (
    <div className="flex flex-col gap-3">
      {/* Language selector */}
      <div className="flex items-center justify-between">
        {!readOnly ? (
          <Select value={language} onValueChange={onLanguageChange}>
            <SelectTrigger className="w-36 h-8 text-xs bg-[hsl(var(--muted))] border-[hsl(var(--border))]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((lang) => (
                <SelectItem key={lang.value} value={lang.value} className="text-xs">
                  {lang.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-xs text-[hsl(var(--muted-foreground))]">
            {selectedLang.label}
          </span>
        )}
      </div>

      {/* Editor */}
      <div
        className="overflow-hidden rounded-md border border-[hsl(var(--border))]"
        style={{ height }}
      >
        <Editor
          height={height}
          language={selectedLang.monacoLang}
          value={code}
          onChange={(val) => onCodeChange(val ?? "")}
          theme="vs-dark"
          options={{
            minimap:              { enabled: false },
            fontSize:             13,
            fontFamily:           "'JetBrains Mono', 'Fira Code', monospace",
            fontLigatures:        true,
            lineNumbers:          "on",
            lineNumbersMinChars:  3,
            scrollBeyondLastLine: false,
            automaticLayout:      true,
            readOnly,
            wordWrap:             "on",
            tabSize:              2,
            insertSpaces:         true,
            folding:              true,
            glyphMargin:          false,
            renderLineHighlight:  "line",
            cursorBlinking:       "smooth",
            smoothScrolling:      true,
            padding:              { top: 12, bottom: 12 },
            scrollbar: {
              verticalScrollbarSize:   6,
              horizontalScrollbarSize: 6,
            },
          }}
        />
      </div>
    </div>
  );
}
