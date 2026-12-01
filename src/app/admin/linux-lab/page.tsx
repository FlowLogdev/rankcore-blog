import { IssueForm, MasterForm } from "./form";
export default function AdminLinuxLab() {
  return (
    <div className="max-w-xl">
      <h1 className="text-3xl">Handbook access codes</h1>
      <p className="my-5 text-muted">
        For a paid external order or printed copy, enter its unique reference.
        Reusing the same reference retrieves its original code. Give that code
        to the buyer with their book. The first reader to redeem a manual code
        receives 30 days.
      </p>
      <IssueForm />
      <MasterForm />
    </div>
  );
}
