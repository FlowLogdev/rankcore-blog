import type { BookCopy } from "@/lib/linux-lab/access";

export function HandbookDownloads({ books }: { books: BookCopy[] }) {
  if (!books.length) return null;

  return (
    <section className="card mt-6 max-w-2xl p-6">
      <h2 className="text-xl">Your Linux Command Handbook</h2>
      <p className="mt-2 text-sm text-muted">
        Keep your PDF after lab access expires. The access page contains your personal lab code.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {books.map((book, index) => (
          <a
            key={book.id}
            className="btn"
            href={`/api/linux-lab/book?copy=${book.id}`}
          >
            {books.length > 1 ? `Download PDF copy ${index + 1}` : "Download handbook PDF"}
          </a>
        ))}
      </div>
    </section>
  );
}
