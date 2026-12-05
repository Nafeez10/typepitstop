const PageLoader = () => (
  <div
    role="status"
    aria-label="Loading page"
    className="flex min-h-[50vh] items-center justify-center text-sm text-[var(--tp-subtext)]"
  >
    <div className="flex items-center gap-3">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--tp-accent)] border-t-transparent" />
      <span className="font-mono-typing">Warming up the grid...</span>
    </div>
  </div>
);

export default PageLoader;

