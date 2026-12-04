import type { Metadata } from "next";
import { PythonWorkbench } from "./workbench";
import { lessons, upstream } from "./lessons";

export const metadata: Metadata = {
  title: "Python Simulator",
  description: "Learn Python with 30 hands-on exercises. Edit and run real Python in your browser, from your first print statement to a final project.",
  alternates: { canonical: "https://blog.rankcore.ai/python-simulator" },
};

export default async function PythonSimulator({ searchParams }: PageProps<"/python-simulator">) {
  const { day } = await searchParams;
  const index = typeof day === "string" && /^\d{1,2}$/.test(day) ? Number(day) - 1 : 0;
  const initialDay = index >= 0 && index < lessons.length ? index : 0;

  return (
    <div className="shell py-8 sm:py-12">
      <h1 className="text-4xl sm:text-5xl">Python Simulator</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Learn Python with 30 free, hands-on exercises. Edit and run your code right in this browser.
      </p>
      <p className="mt-3 text-sm text-muted">
        Pair each RankCore exercise with the original{" "}
        <a href={upstream} className="text-blue underline" target="_blank" rel="noopener noreferrer">
          30 Days of Python course by Asabeneh Yetayeh
        </a>.
      </p>
      <PythonWorkbench initialDay={initialDay} />
    </div>
  );
}
