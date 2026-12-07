import Link from "next/link";
import { PythonWorkbench } from "@/app/python-simulator/workbench";

const sample = {
  title: "Calculate a session total",
  task: "Each practice session lasts 12 minutes. With three sessions, print Practice total: 36 minutes.",
  starter: "minutes_per_session = 12\nsessions = 3\n# Calculate the total and print it using an f-string.\n",
  expected: "Practice total: 36 minutes",
};

export const metadata = { title: "Free sample Python lab" };

export default function SamplePage() {
  return (
    <div className="shell py-10">
      <Link href="/python-course" className="text-sm text-cyan-200 hover:underline">Back to syllabus</Link>
      <h1 className="mt-4 text-4xl">Your first Python lab</h1>
      <p className="mt-3 max-w-2xl text-slate-300">
        Multiply two values, then use an f-string to put the result in a sentence. For example, print(f&quot;Total: {"{total}"}&quot;) puts the value of total after the label.
      </p>
      <PythonWorkbench initialDay={0} lessons={[sample]} paidUntil={null} standaloneKey="course-sample" />
    </div>
  );
}
