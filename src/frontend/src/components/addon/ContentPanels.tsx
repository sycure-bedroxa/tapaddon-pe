import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen,
  FileText,
  Files,
  History,
  MessageSquare,
} from "lucide-react";
import type { Addon, Author, Comment, Version } from "../../backend";
import CommentsSection from "./CommentsSection";

interface ContentPanelsProps {
  addon: Addon;
  versions: Version[];
  comments?: Comment[];
  author?: Author;
}

// Lightweight Markdown renderer — no external dependencies
function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  const parseInline = (text: string): React.ReactNode[] => {
    const parts: React.ReactNode[] = [];
    // Process inline patterns: bold, italic, inline code, links
    const regex =
      /(\*\*\*(.+?)\*\*\*|\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)|~~(.+?)~~)/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    // biome-ignore lint/suspicious/noAssignInExpressions: standard regex exec loop pattern
    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }
      if (match[2]) {
        // Bold + italic ***text***
        parts.push(
          <strong key={match.index}>
            <em>{match[2]}</em>
          </strong>,
        );
      } else if (match[3]) {
        // Bold **text**
        parts.push(<strong key={match.index}>{match[3]}</strong>);
      } else if (match[4]) {
        // Italic *text*
        parts.push(<em key={match.index}>{match[4]}</em>);
      } else if (match[5]) {
        // Inline code `code`
        parts.push(
          <code key={match.index} className="md-inline-code">
            {match[5]}
          </code>,
        );
      } else if (match[6] && match[7]) {
        // Link [text](url)
        parts.push(
          <a
            key={match.index}
            href={match[7]}
            target="_blank"
            rel="noopener noreferrer"
            className="md-link"
          >
            {match[6]}
          </a>,
        );
      } else if (match[8]) {
        // Strikethrough ~~text~~
        parts.push(<del key={match.index}>{match[8]}</del>);
      }
      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : [text];
  };

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    if (line.startsWith("```")) {
      const _lang = line.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      elements.push(
        <pre key={i} className="md-code-block">
          <code>{codeLines.join("\n")}</code>
        </pre>,
      );
      i++;
      continue;
    }

    // Headings
    const h3Match = line.match(/^### (.+)/);
    const h2Match = line.match(/^## (.+)/);
    const h1Match = line.match(/^# (.+)/);

    if (h1Match) {
      elements.push(
        <h1 key={i} className="md-h1">
          {parseInline(h1Match[1])}
        </h1>,
      );
      i++;
      continue;
    }
    if (h2Match) {
      elements.push(
        <h2 key={i} className="md-h2">
          {parseInline(h2Match[1])}
        </h2>,
      );
      i++;
      continue;
    }
    if (h3Match) {
      elements.push(
        <h3 key={i} className="md-h3">
          {parseInline(h3Match[1])}
        </h3>,
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (line.match(/^(-{3,}|\*{3,}|_{3,})$/)) {
      elements.push(<hr key={i} className="md-hr" />);
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].startsWith("> ")) {
        quoteLines.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <blockquote key={i} className="md-blockquote">
          {quoteLines.map((ql, qi) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: line index is stable in static markdown
            <p key={qi}>{parseInline(ql)}</p>
          ))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (line.match(/^[-*+] /)) {
      const listItems: string[] = [];
      while (i < lines.length && lines[i].match(/^[-*+] /)) {
        listItems.push(lines[i].slice(2));
        i++;
      }
      elements.push(
        <ul key={i} className="md-ul">
          {listItems.map((item, li) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: list item index is stable in static markdown
            <li key={li}>{parseInline(item)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (line.match(/^\d+\. /)) {
      const listItems: string[] = [];
      while (i < lines.length && lines[i].match(/^\d+\. /)) {
        listItems.push(lines[i].replace(/^\d+\. /, ""));
        i++;
      }
      elements.push(
        <ol key={i} className="md-ol">
          {listItems.map((item, li) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: list item index is stable in static markdown
            <li key={li}>{parseInline(item)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // Empty line — skip
    if (line.trim() === "") {
      i++;
      continue;
    }

    // Regular paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].match(/^(#{1,6} |[-*+] |\d+\. |> |```|-{3,}|\*{3,})/)
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    if (paraLines.length > 0) {
      elements.push(
        <p key={i} className="md-p">
          {paraLines.map((pl, pi) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: paragraph line index is stable in static markdown
            <span key={pi}>
              {parseInline(pl)}
              {pi < paraLines.length - 1 && <br />}
            </span>
          ))}
        </p>,
      );
    } else {
      i++;
    }
  }

  return <div className="markdown-content">{elements}</div>;
}

function InstallInstructions({ addonTitle }: { addonTitle: string }) {
  const steps = {
    android: [
      "Download the .mcpack or .mcaddon file",
      "Open your file manager and locate the downloaded file",
      "Tap the file — Minecraft will open automatically",
      "The addon will be imported into Minecraft",
      "Create a new world or edit an existing one",
      "Enable the addon under Behavior Packs or Resource Packs",
    ],
    ios: [
      "Download the .mcpack or .mcaddon file",
      'Tap "Open in Minecraft" when prompted',
      "The addon will be imported automatically",
      "Open Minecraft and create or edit a world",
      "Enable the addon in world settings",
    ],
    windows: [
      "Download the .mcpack or .mcaddon file",
      "Double-click the file to open with Minecraft",
      "Minecraft will launch and import the addon",
      "Create a new world or edit an existing one",
      "Enable the addon under Behavior Packs or Resource Packs",
      'Click "Play" to start your world with the addon',
    ],
  };

  return (
    <div className="space-y-6">
      <p className="text-sm" style={{ color: "#9CA3AF" }}>
        Follow these steps to install{" "}
        <strong style={{ color: "#E5E7EB" }}>{addonTitle}</strong> on your
        device:
      </p>
      {(["android", "ios", "windows"] as const).map((platform) => (
        <div key={platform} className="space-y-3">
          <h4
            className="font-semibold text-sm capitalize flex items-center gap-2"
            style={{ color: "#E5E7EB" }}
          >
            <span
              className="w-6 h-6 rounded flex items-center justify-center text-xs"
              style={{
                backgroundColor: "rgba(34,197,94,0.15)",
                border: "1px solid rgba(34,197,94,0.3)",
                color: "#22C55E",
              }}
            >
              {platform === "android" ? "🤖" : platform === "ios" ? "🍎" : "🪟"}
            </span>
            {platform === "android"
              ? "Android"
              : platform === "ios"
                ? "iOS / iPadOS"
                : "Windows 10/11"}
          </h4>
          <ol className="space-y-2">
            {steps[platform].map((step, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: install step index is stable and ordered
                key={i}
                className="flex items-start gap-3 text-sm"
                style={{ color: "#9CA3AF" }}
              >
                <span
                  className="shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold mt-0.5"
                  style={{
                    backgroundColor: "rgba(34,197,94,0.15)",
                    border: "1px solid rgba(34,197,94,0.3)",
                    color: "#22C55E",
                  }}
                >
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

export default function ContentPanels({
  addon,
  versions,
  comments: _comments,
  author: _author,
}: ContentPanelsProps) {
  return (
    <Tabs defaultValue="description" className="w-full">
      <TabsList
        className="w-full flex flex-wrap h-auto gap-1 p-1 rounded-xl mb-4"
        style={{ backgroundColor: "#111827", border: "1px solid #1F2937" }}
      >
        <TabsTrigger
          value="description"
          className="flex items-center gap-1.5 text-xs rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          <FileText className="w-3.5 h-3.5" /> Description
        </TabsTrigger>
        <TabsTrigger
          value="changelog"
          className="flex items-center gap-1.5 text-xs rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          <History className="w-3.5 h-3.5" /> Changelog
        </TabsTrigger>
        <TabsTrigger
          value="install"
          className="flex items-center gap-1.5 text-xs rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          <BookOpen className="w-3.5 h-3.5" /> Install Guide
        </TabsTrigger>
        <TabsTrigger
          value="files"
          className="flex items-center gap-1.5 text-xs rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          <Files className="w-3.5 h-3.5" /> Files
        </TabsTrigger>
        <TabsTrigger
          value="comments"
          className="flex items-center gap-1.5 text-xs rounded-lg data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
        >
          <MessageSquare className="w-3.5 h-3.5" /> Reviews
        </TabsTrigger>
      </TabsList>

      <TabsContent value="description" className="mt-0">
        <div
          className="rounded-xl p-5"
          style={{ backgroundColor: "#0F172A", border: "1px solid #1F2937" }}
        >
          {addon.description ? (
            <MarkdownRenderer content={addon.description} />
          ) : (
            <p className="text-sm italic" style={{ color: "#9CA3AF" }}>
              No description provided.
            </p>
          )}
        </div>
      </TabsContent>

      <TabsContent value="changelog" className="mt-0">
        {versions.length === 0 ? (
          <p className="text-sm italic" style={{ color: "#9CA3AF" }}>
            No changelog available.
          </p>
        ) : (
          <div className="space-y-4">
            {[...versions].reverse().map((v, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: version list has no stable unique id
                key={i}
                className="p-4 rounded-xl"
                style={{
                  backgroundColor: "#0F172A",
                  border: "1px solid #1F2937",
                }}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className="px-2 py-0.5 rounded text-xs font-mono font-bold"
                    style={{
                      backgroundColor: "rgba(34,197,94,0.15)",
                      border: "1px solid rgba(34,197,94,0.3)",
                      color: "#22C55E",
                    }}
                  >
                    v{v.versionString}
                  </span>
                  <span className="text-xs" style={{ color: "#9CA3AF" }}>
                    MC {v.mcVersion}
                  </span>
                </div>
                <p
                  className="text-sm whitespace-pre-wrap"
                  style={{ color: "#9CA3AF" }}
                >
                  {v.changelog || "No changelog for this version."}
                </p>
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="install" className="mt-0">
        <InstallInstructions addonTitle={addon.title} />
      </TabsContent>

      <TabsContent value="files" className="mt-0">
        {versions.length === 0 ? (
          <p className="text-sm italic" style={{ color: "#9CA3AF" }}>
            No files available.
          </p>
        ) : (
          <div className="space-y-2">
            {versions.map((v, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: version list has no stable unique id
                key={i}
                className="flex items-center justify-between p-3 rounded-xl"
                style={{
                  backgroundColor: "#0F172A",
                  border: "1px solid #1F2937",
                }}
              >
                <div className="flex items-center gap-3">
                  <Files className="w-4 h-4" style={{ color: "#22C55E" }} />
                  <div>
                    <div
                      className="text-sm font-medium"
                      style={{ color: "#E5E7EB" }}
                    >
                      v{v.versionString}
                    </div>
                    <div className="text-xs" style={{ color: "#9CA3AF" }}>
                      MC {v.mcVersion} ·{" "}
                      {Number(v.fileSize) > 0
                        ? `${(Number(v.fileSize) / 1_048_576).toFixed(1)} MB`
                        : "Unknown size"}
                    </div>
                  </div>
                </div>
                {v.fileUrl ? (
                  <a
                    href={v.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                    style={{ backgroundColor: "#22C55E", color: "#0F172A" }}
                    aria-label={`Download version ${v.versionString}`}
                  >
                    Download
                  </a>
                ) : (
                  <span className="text-xs" style={{ color: "#9CA3AF" }}>
                    No file
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </TabsContent>

      <TabsContent value="comments" className="mt-0">
        <CommentsSection addonId={addon.id} />
      </TabsContent>
    </Tabs>
  );
}
