import { useMemo, useState } from "react";
import { json } from "@codemirror/lang-json";
import { yaml as yamlLanguage } from "@codemirror/lang-yaml";
import type { Extension } from "@codemirror/state";
import { gutter, GutterMarker } from "@codemirror/view";
import CodeMirror from "@uiw/react-codemirror";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { Comment, DtoFormat } from "@/lib/api/types";

interface CreateLineCommentInput {
  body: string;
  requiresReview: boolean;
  lineStart: number;
  lineEnd: number;
  dtoFormat: DtoFormat;
}

interface EndpointDtoEditorProps {
  dtoFormat: DtoFormat;
  dtoContent: string;
  createNewVersion: boolean;
  commentsOpen: boolean;
  comments: Comment[];
  isSavingDto: boolean;
  isCreatingComment: boolean;
  isReplying: boolean;
  onDtoFormatChange: (nextFormat: DtoFormat) => void;
  onCreateNewVersionChange: (nextValue: boolean) => void;
  onDtoContentChange: (nextContent: string) => void;
  onSaveDto: () => Promise<void>;
  onFormatJson: () => void;
  onCreateLineComment: (input: CreateLineCommentInput) => Promise<void>;
  onReplyComment: (commentId: string, body: string) => Promise<void>;
  onResolveComment: (commentId: string) => void;
  onFocusDto: () => void;
  onLocalEdit: (nextLength: number) => void;
  editorError: string | null;
}

class CommentMarker extends GutterMarker {
  private hasOpenThread: boolean;

  constructor(hasOpenThread: boolean) {
    super();
    this.hasOpenThread = hasOpenThread;
  }

  toDOM(): HTMLElement {
    const icon = document.createElement("span");
    icon.textContent = "●";
    icon.className = this.hasOpenThread ? "text-amber-500" : "text-slate-400";
    icon.title = "Open line comment thread";
    return icon;
  }
}

export function EndpointDtoEditor({
  dtoFormat,
  dtoContent,
  createNewVersion,
  commentsOpen,
  comments,
  isSavingDto,
  isCreatingComment,
  isReplying,
  onDtoFormatChange,
  onCreateNewVersionChange,
  onDtoContentChange,
  onSaveDto,
  onFormatJson,
  onCreateLineComment,
  onReplyComment,
  onResolveComment,
  onFocusDto,
  onLocalEdit,
  editorError
}: EndpointDtoEditorProps): JSX.Element {
  const [selectedLine, setSelectedLine] = useState<number>(1);
  const [commentBody, setCommentBody] = useState("");
  const [requiresReview, setRequiresReview] = useState(false);
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");

  const lineComments = useMemo(
    () =>
      comments.filter(
        (comment) =>
          comment.target === "dto" &&
          comment.dto_format === dtoFormat &&
          comment.line_start !== null &&
          comment.line_end !== null
      ),
    [comments, dtoFormat]
  );

  const lineCommentMap = useMemo(() => {
    const map = new Map<number, { total: number; hasOpen: boolean }>();
    for (const comment of lineComments) {
      const line = comment.line_start;
      if (line === null) {
        continue;
      }
      const existing = map.get(line) ?? { total: 0, hasOpen: false };
      existing.total += 1;
      existing.hasOpen = existing.hasOpen || comment.resolved_at === null;
      map.set(line, existing);
    }
    return map;
  }, [lineComments]);

  const topLevelLineComments = useMemo(() => {
    const commentIds = new Set(lineComments.map((comment) => comment.id));
    return lineComments.filter(
      (comment) =>
        (!comment.parent_comment_id || !commentIds.has(comment.parent_comment_id)) &&
        comment.line_start !== null &&
        comment.line_end !== null &&
        selectedLine >= comment.line_start &&
        selectedLine <= comment.line_end
    );
  }, [lineComments, selectedLine]);

  const repliesByParent = useMemo(() => {
    const map: Record<string, Comment[]> = {};
    for (const comment of lineComments) {
      if (!comment.parent_comment_id) {
        continue;
      }
      const bucket = map[comment.parent_comment_id] ?? [];
      bucket.push(comment);
      map[comment.parent_comment_id] = bucket;
    }
    return map;
  }, [lineComments]);

  const editorExtensions = useMemo<Extension[]>(() => {
    const syntax = dtoFormat === "json" ? json() : yamlLanguage();

    if (!commentsOpen) {
      return [syntax];
    }

    const markerExtension = gutter({
      class: "cm-line-comment-gutter",
      lineMarker(_view, line) {
        const lineNumber = _view.state.doc.lineAt(line.from).number;
        const info = lineCommentMap.get(lineNumber);
        if (!info) {
          return null;
        }
        return new CommentMarker(info.hasOpen);
      },
      initialSpacer: () => new CommentMarker(false),
      domEventHandlers: {
        mousedown(_view, line, event) {
          const lineNumber = _view.state.doc.lineAt(line.from).number;
          if (!lineCommentMap.has(lineNumber)) {
            return false;
          }
          event.preventDefault();
          setSelectedLine(lineNumber);
          return true;
        }
      }
    });

    return [syntax, markerExtension];
  }, [commentsOpen, dtoFormat, lineCommentMap]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>DTO editor</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="h-10 rounded-md border border-border bg-background px-3 text-sm"
            value={dtoFormat}
            onChange={(event) => onDtoFormatChange(event.target.value as DtoFormat)}
          >
            <option value="json">JSON</option>
            <option value="yaml">YAML</option>
          </select>

          <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <input
              checked={createNewVersion}
              type="checkbox"
              onChange={(event) => onCreateNewVersionChange(event.target.checked)}
            />
            Mark as new DTO version
          </label>

          <Button size="sm" type="button" variant="outline" onClick={onFormatJson}>
            Format JSON
          </Button>

          <Badge variant="neutral">Selected line: {selectedLine}</Badge>
        </div>

        <CodeMirror
          value={dtoContent}
          minHeight="360px"
          maxHeight="520px"
          theme="dark"
          extensions={editorExtensions}
          basicSetup={{
            lineNumbers: true,
            foldGutter: true,
            highlightActiveLine: true
          }}
          onFocus={onFocusDto}
          onUpdate={(viewUpdate) => {
            const line = viewUpdate.state.doc.lineAt(viewUpdate.state.selection.main.head).number;
            setSelectedLine(line);
          }}
          onChange={(value) => {
            onDtoContentChange(value);
            onLocalEdit(value.length);
          }}
        />

        <Button
          type="button"
          disabled={isSavingDto}
          onClick={() => {
            void onSaveDto();
          }}
        >
          {isSavingDto ? "Saving DTO..." : "Save DTO"}
        </Button>

        {editorError ? <p className="text-sm text-red-600">{editorError}</p> : null}

        {commentsOpen ? (
          <div className="space-y-3 rounded-md border border-border p-3">
            <p className="text-sm font-semibold">Line comments</p>
            <form
              className="space-y-2"
              onSubmit={async (event) => {
                event.preventDefault();
                const body = commentBody.trim();
                if (!body) {
                  return;
                }
                await onCreateLineComment({
                  body,
                  requiresReview,
                  lineStart: selectedLine,
                  lineEnd: selectedLine,
                  dtoFormat
                });
                setCommentBody("");
                setRequiresReview(false);
              }}
            >
              <Textarea
                value={commentBody}
                onChange={(event) => setCommentBody(event.target.value)}
                placeholder={`Add line comment on line ${selectedLine}`}
              />
              <label className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                <input
                  checked={requiresReview}
                  type="checkbox"
                  onChange={(event) => setRequiresReview(event.target.checked)}
                />
                Flag for review
              </label>
              <Button type="submit" size="sm" disabled={isCreatingComment}>
                {isCreatingComment ? "Adding..." : `Comment line ${selectedLine}`}
              </Button>
            </form>

            {topLevelLineComments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No comments for selected line.</p>
            ) : (
              <div className="space-y-2">
                {topLevelLineComments.map((comment) => (
                  <div key={comment.id} className="rounded-md border border-border p-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium">{comment.user_id}</p>
                      <div className="flex items-center gap-2">
                        {comment.requires_review ? <Badge variant="warning">Review</Badge> : null}
                        {comment.resolved_at ? <Badge variant="success">Resolved</Badge> : <Badge variant="neutral">Open</Badge>}
                      </div>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{comment.body}</p>

                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => setReplyTargetId(comment.id)}>
                        Reply
                      </Button>
                      {!comment.resolved_at ? (
                        <Button type="button" size="sm" variant="outline" onClick={() => onResolveComment(comment.id)}>
                          Resolve
                        </Button>
                      ) : null}
                    </div>

                    {(repliesByParent[comment.id] ?? []).map((reply) => (
                      <div key={reply.id} className="mt-2 rounded-md border border-border/60 bg-muted/30 p-2">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-medium">{reply.user_id}</p>
                          {reply.resolved_at ? <Badge variant="success">Resolved</Badge> : null}
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-xs">{reply.body}</p>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {replyTargetId ? (
              <form
                className="rounded-md border border-border p-2"
                onSubmit={async (event) => {
                  event.preventDefault();
                  const trimmed = replyBody.trim();
                  if (!trimmed) {
                    return;
                  }
                  await onReplyComment(replyTargetId, trimmed);
                  setReplyBody("");
                  setReplyTargetId(null);
                }}
              >
                <p className="mb-2 text-xs font-medium">Reply to {replyTargetId}</p>
                <Textarea value={replyBody} onChange={(event) => setReplyBody(event.target.value)} />
                <div className="mt-2 flex gap-2">
                  <Button type="submit" size="sm" disabled={isReplying}>
                    {isReplying ? "Sending..." : "Send reply"}
                  </Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setReplyTargetId(null)}>
                    Cancel
                  </Button>
                </div>
              </form>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
