export default function Loading() {
  return (
    <div className="mx-auto flex max-w-7xl items-center justify-center px-4 py-32 sm:px-6">
      <div
        className="h-10 w-10 animate-spin rounded-full border-4 border-slate-700 border-t-amber-500"
        role="status"
        aria-label="Chargement"
      />
    </div>
  );
}
