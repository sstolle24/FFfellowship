/** Key 3: the Bill's Story worksheet to print or fill in offline (both parts in one file). */
export function WorksheetDownload({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-lg border border-line bg-panel p-3 text-sm ${className}`}>
      <p className="font-semibold text-ink">Prefer to work offline?</p>
      <p className="mt-1 text-muted">Download the Bill&apos;s Story worksheet (Parts 1 and 2), fill it in or print it, then upload your finished worksheet on each part&apos;s page.</p>
      <div className="mt-2 flex flex-wrap gap-3">
        <a href="/app/downloads/bills-story-worksheet.doc" className="font-semibold text-gold underline">Download for Word (.doc)</a>
        <a href="/app/downloads/bills-story-worksheet.pdf" className="font-semibold text-gold underline">Download to print (PDF)</a>
      </div>
    </div>
  );
}
