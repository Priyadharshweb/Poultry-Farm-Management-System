import PageHeader from '../../components/PageHeader';
import FeedIssuesPanel from './FeedIssuesPanel';

export default function FeedIssues() {
  return (
    <>
      <PageHeader title="Feed Issues" subtitle="Feed handed out to flocks, with quantity and cost. Filter by flock or date, and record new issues." />
      <FeedIssuesPanel />
    </>
  );
}
