import ScrollListExample from "./ScrollListExample";
import { pageMetadata } from "@/lib/metadata";
import { repositoryStore } from "@/models/Base";

export const generateMetadata = ({
  params,
}: {
  params: Promise<{ lang: string }>;
}) => pageMetadata(params, "scroll_list");

export default async function ScrollListPage() {
  const list = await repositoryStore.getList({}, 1);

  return <ScrollListExample initialData={list} />;
}
