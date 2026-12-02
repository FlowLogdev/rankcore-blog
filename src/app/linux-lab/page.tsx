import Image from "next/image";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { activeUntil, fulfillBook, purchases } from "@/lib/linux-lab/access";
import { HANDBOOK } from "@/lib/linux-lab/product";
import { formatPrice } from "@/lib/site";
import { buyBook, redeemBook } from "./actions";
import { LabTerminal } from "./terminal";

export const metadata = {
  title: "Linux practice lab | RankCore Handbook",
  description:
    "Redeem your handbook code and practice in a real browser-based Linux guest.",
};

export default async function LinuxLab({
  searchParams,
}: PageProps<"/linux-lab">) {
  const user = await getUser(),
    query = await searchParams;
  let pending = false;
  if (
    user &&
    typeof query.session_id === "string" &&
    /^cs_(test_|live_)?[A-Za-z0-9]{12,180}$/.test(query.session_id)
  ) {
    try {
      pending = !(await fulfillBook(query.session_id, user.id));
    } catch {
      pending = true;
    }
  }
  const [expires, books] = user
    ? await Promise.all([activeUntil(user.id), purchases(user.id)])
    : [null, []];
  const price = !books.length
    ? formatPrice(HANDBOOK.cents, HANDBOOK.currency)
    : null;
  return (
    <div className="shell py-10 sm:py-14">
      {!expires && price ? (
        <section className="grid items-center gap-6 border-b border-line pb-8 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-9">
          <Image
            src="/rankcore-linux-handbook-shield.jpg"
            alt="Linux Command Handbook cover by Fabio Almeida and RankCore AI"
            width={1530}
            height={1980}
            sizes="(min-width: 640px) 180px, 150px"
            className="h-auto w-[150px] rounded-md border border-line shadow-lg sm:w-[180px]"
          />
          <div>
            <h1 className="text-4xl sm:text-5xl">Linux Command Handbook</h1>
            <p className="mt-2 text-blue">Fabio Almeida · RankCore AI</p>
            <p className="my-4 max-w-xl text-muted">
              Get the PDF and 30 days of hands-on Linux practice in your
              browser. Your practice period starts when you redeem the code in
              your copy.
            </p>
            <form action={buyBook}>
              <button className="btn">Buy the handbook · {price}</button>
            </form>
          </div>
        </section>
      ) : (
        <>
          <p className="eyebrow mb-3">Linux Command Handbook</p>
          <h1 className="text-4xl sm:text-5xl">Linux practice lab</h1>
          <p className="mt-3 max-w-2xl text-muted">
            {expires
              ? "A fresh Buildroot Linux guest runs in this browser. Practice with BusyBox commands, a writable filesystem, and eight graded tasks. Guest files and scores reset on reload."
              : "Each handbook comes with 30 days of browser-based Linux practice. Your access starts the first time you redeem your copy’s code."}
          </p>
        </>
      )}
      {pending && (
        <p role="status" className="mt-5 text-muted">
          Payment is being verified. Return to this page shortly for your
          handbook.
        </p>
      )}
      {query.message === "code" && (
        <p role="alert" className="mt-5 text-[#ffb4c0]">
          This code could not be activated. Check its spelling, the account, and
          its expiration.
        </p>
      )}
      {query.message === "store" && (
        <p role="alert" className="mt-5 text-[#ffb4c0]">
          The handbook store is being prepared. Please try again later.
        </p>
      )}
      {expires ? (
        <>
          <p className="mt-4 text-sm text-blue">
            Access through{" "}
            {new Date(expires).toLocaleString("en-US", {
              dateStyle: "long",
              timeStyle: "short",
              timeZone: "UTC",
            })}{" "}
            UTC.
          </p>
          <LabTerminal expires={expires} />
        </>
      ) : (
        <section className="my-8 grid gap-5 md:grid-cols-2">
          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl">Activate your copy</h2>
            {user ? (
              <form action={redeemBook} className="mt-5 grid gap-4">
                <label className="field">
                  Code printed on your access page
                  <input
                    className="input font-mono"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    name="code"
                    maxLength={80}
                    required
                    placeholder="RCL-…"
                  />
                </label>
                <button className="btn justify-self-start">
                  Start my 30 days
                </button>
              </form>
            ) : (
              <>
                <p className="my-5 text-muted">
                  Sign in with the RankCore account you want to use for
                  practice.
                </p>
                <Link className="btn" href="/login?next=%2Flinux-lab">
                  Sign in to redeem
                </Link>{" "}
                <Link
                  className="ml-3 text-blue"
                  href="/signup?next=%2Flinux-lab"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
          <div className="card p-6 sm:p-8">
            <h2 className="text-2xl">Practice in a Linux guest</h2>
            <p className="my-4 text-muted">
              Use the shell to process logs, set file permissions, create an
              archive, and write executable scripts. Switch to a 20-minute timed
              session when you are ready.
            </p>
            <p className="text-sm text-muted">
              The guest runs locally with 64 MB of RAM. Package installation,
              systemd, and Kubernetes exercises in the book require a separate
              environment.
            </p>
          </div>
        </section>
      )}
      {books.length > 0 && (
        <section className="card mt-6 max-w-2xl p-6">
          <h2 className="text-xl">Your handbook</h2>
          <p className="mt-2 text-sm text-muted">
            Keep your PDF after lab access expires. Its access page contains the
            code assigned to this copy.
          </p>
          {books.map((book, i) => (
            <a
              key={book.id}
              className="btn btn-ghost mt-4 mr-2"
              href={"/api/linux-lab/book?copy=" + book.id}
            >
              Download {books.length > 1 ? "copy " + (i + 1) : "your PDF"}
            </a>
          ))}
        </section>
      )}
      <p className="mt-6 text-xs text-muted">
        Guest powered by{" "}
        <a href="https://github.com/copy/v86" className="underline">
          v86
        </a>{" "}
        and the upstream{" "}
        <a href="https://copy.sh/v86/?profile=buildroot" className="underline">
          Buildroot Linux image
        </a>
        .
      </p>
    </div>
  );
}
