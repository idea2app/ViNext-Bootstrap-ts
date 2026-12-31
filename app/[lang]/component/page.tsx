import ComponentExamples from "./Example";
import { pageMetadata } from "@/lib/metadata";

export const generateMetadata = ({ params }: { params: Promise<{ lang: string }> }) =>
  pageMetadata(params, "component", "examples");

export default function ComponentPage() {
  return <ComponentExamples />;
}
