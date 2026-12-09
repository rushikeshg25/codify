"use client";

import { getFileType } from "@/lib/fileType";
import { useEffect, useReducer, useState } from "react";
import { updateDrafts, pendingDrafts } from "@/lib/editor-draft";
import AceEditor from "react-ace";
import "ace-builds/src-noconflict/mode-javascript";
import "ace-builds/src-noconflict/mode-typescript";
import "ace-builds/src-noconflict/mode-python";
import "ace-builds/src-noconflict/mode-java";
import "ace-builds/src-noconflict/mode-xml";
import "ace-builds/src-noconflict/mode-ruby";
import "ace-builds/src-noconflict/mode-sass";
import "ace-builds/src-noconflict/mode-markdown";
import "ace-builds/src-noconflict/mode-mysql";
import "ace-builds/src-noconflict/mode-json";
import "ace-builds/src-noconflict/mode-html";
import "ace-builds/src-noconflict/mode-handlebars";
import "ace-builds/src-noconflict/mode-golang";
import "ace-builds/src-noconflict/mode-csharp";
import "ace-builds/src-noconflict/mode-coffee";
import "ace-builds/src-noconflict/mode-css";
import "ace-builds/src-noconflict/mode-text";
import "ace-builds/src-noconflict/theme-solarized_dark";
import "ace-builds/src-noconflict/theme-solarized_light";
import "ace-builds/src-noconflict/ext-language_tools";
import { useTheme } from "next-themes";
import useSocket from "@/lib/socket";
import { codegroundApiUrl, codegroundWsUrl } from "@/lib/config";

interface EditorProps {
  file: string;
  codegroundId: string;
  accessToken: string;
}

export function EditorWindow(props: EditorProps) {
  // A different workspace or credential must not inherit another session's drafts.
  return (
    <EditorSession
      key={JSON.stringify([props.codegroundId, props.accessToken])}
      {...props}
    />
  );
}

function EditorSession({ file, codegroundId, accessToken }: EditorProps) {
  const [drafts, dispatch] = useReducer(updateDrafts, {});
  const [error, setError] = useState<{ file: string; message: string } | null>(
    null,
  );
  const [retry, setRetry] = useState(0);
  const { theme } = useTheme();
  const socket = useSocket(codegroundWsUrl(codegroundId), accessToken);
  const draft = Object.hasOwn(drafts, file) ? drafts[file] : undefined;
  const pending = pendingDrafts(drafts);
  const loadError = error?.file === file ? error.message : null;

  useEffect(() => {
    if (!file || (draft && draft.content !== draft.sentContent)) return;
    const previousContent = draft?.content;
    const controller = new AbortController();
    let active = true;
    setError(null);
    (async () => {
      try {
        const response = await fetch(
          `${codegroundApiUrl(codegroundId)}/files/content?file=${encodeURIComponent(file)}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: controller.signal,
          },
        );
        if (!response.ok)
          throw new Error(`Failed to load file (${response.status})`);
        const result: unknown = await response.json();
        if (
          !result ||
          typeof result !== "object" ||
          !("content" in result) ||
          typeof result.content !== "string"
        )
          throw new Error("The file server returned invalid content.");
        if (active)
          dispatch({
            type: "loaded",
            file,
            content: result.content,
            previousContent,
          });
      } catch (cause) {
        if (active)
          setError({
            file,
            message:
              cause instanceof Error ? cause.message : "Could not load file.",
          });
      }
    })();
    return () => {
      active = false;
      controller.abort();
    };
    // Capture the selected file's draft once. Local edits must not restart a load.
  }, [file, codegroundId, accessToken, retry]);

  useEffect(() => {
    if (!socket || !pending.length) return;
    const timer = setTimeout(() => {
      if (!socket.connected) return;
      for (const [path, value] of pending) {
        socket.emit("file:change", { file: path, content: value.content });
        dispatch({ type: "sent", file: path, content: value.content });
      }
    }, 3000);
    return () => clearTimeout(timer);
  }, [drafts, socket]);

  useEffect(() => {
    if (!pending.length) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending.length]);

  return (
    <div className="flex flex-col">
      <div className="font-mono text-sm text-center py-1 break-all">
        {file || "Select a file"}
      </div>
      <p role="status" className="px-3 py-1 text-xs text-muted-foreground">
        {loadError ||
          (!file
            ? "Choose a file to edit."
            : !draft
              ? "Loading file…"
              : !socket
                ? "Disconnected. Edits stay in this session until reconnection."
                : pending.length
                  ? "Changes queued…"
                  : "Connected. Changes are sent automatically; server persistence is not confirmed.")}
      </p>
      {loadError && (
        <button type="button" onClick={() => setRetry((value) => value + 1)}>
          Retry loading file
        </button>
      )}
      <AceEditor
        width="100%"
        mode={getFileType({ selectedFile: file })}
        value={draft?.content ?? ""}
        readOnly={!draft}
        onChange={(content) => dispatch({ type: "edited", file, content })}
        placeholder="Code goes here..."
        theme={theme === "dark" ? "solarized_dark" : "solarized_light"}
        fontSize={16}
        lineHeight={19}
        showPrintMargin={true}
        showGutter={true}
        highlightActiveLine={true}
        setOptions={{
          enableBasicAutocompletion: true,
          enableLiveAutocompletion: false,
          enableSnippets: true,
          enableMobileMenu: false,
          showLineNumbers: true,
          tabSize: 2,
        }}
      />
    </div>
  );
}
