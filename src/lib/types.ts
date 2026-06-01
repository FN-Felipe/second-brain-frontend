export type DocumentSummary = {
  id: string;
  title: string;
  sourceType: "text" | "pdf";
  status: "processing" | "ready" | "error";
  createdAt: string;
};
