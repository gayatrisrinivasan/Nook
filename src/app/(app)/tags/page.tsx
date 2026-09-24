import { TagsManager } from "./tags-manager";

export default function TagsPage() {
  return (
    <div className="max-w-xl">
      <h1 className="mb-4 text-2xl font-bold">Tags</h1>
      <TagsManager />
    </div>
  );
}
