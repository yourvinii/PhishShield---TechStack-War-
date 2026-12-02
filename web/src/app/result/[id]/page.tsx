import Link from 'next/link';
import { getSubmissionById } from '@/lib/db';
import { ResultView } from '@/components/ResultView';

export const dynamic = 'force-dynamic';

export default async function ResultPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const found = await getSubmissionById(id);

  if (!found) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-100">Result not found</h1>
        <p className="text-sm text-slate-400">
          This triage report may have expired or does not exist.
        </p>
        <Link
          href="/"
          className="inline-block rounded-xl bg-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
        >
          Back to Analyzer
        </Link>
      </div>
    );
  }

  return (
    <ResultView
      id={found.record.id}
      analysis={found.analysis}
      learnerGuess={found.record.learner_guess}
      outcome={found.record.outcome}
      createdAt={found.record.created_at}
    />
  );
}
