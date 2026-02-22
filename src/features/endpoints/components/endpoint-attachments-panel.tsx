import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { EndpointAttachment } from "@/lib/api/types";

interface EndpointAttachmentsPanelProps {
  attachments: EndpointAttachment[];
  previews: Record<string, string>;
  isUploading: boolean;
  onUpload: (file: File) => void;
}

export function EndpointAttachmentsPanel({
  attachments,
  previews,
  isUploading,
  onUpload
}: EndpointAttachmentsPanelProps): JSX.Element {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Screenshot attachments</CardTitle>
        <label className="inline-flex cursor-pointer items-center rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-muted">
          <input
            className="hidden"
            type="file"
            accept="image/*"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                onUpload(file);
                event.target.value = "";
              }
            }}
          />
          {isUploading ? "Uploading..." : "Attach screenshot"}
        </label>
      </CardHeader>
      <CardContent>
        {attachments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No screenshots attached yet.</p>
        ) : (
          <div className="space-y-3">
            {attachments.map((attachment) => (
              <div key={attachment.id} className="rounded-md border border-border bg-muted/20 p-2">
                {previews[attachment.id] ? (
                  <img
                    src={previews[attachment.id]}
                    alt={attachment.original_name}
                    className="h-56 w-full rounded-md object-contain"
                  />
                ) : (
                  <div className="flex h-56 items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">
                    Preview unavailable
                  </div>
                )}
                <p className="mt-2 truncate text-xs font-medium">{attachment.original_name}</p>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
