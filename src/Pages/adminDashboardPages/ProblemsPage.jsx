import { useState } from 'react';
import { toast } from 'react-toastify';
import AdminList, { AdminTitle } from '../../components/admin/AdminList';
import { ConfirmDialog } from '../../components/ui/Dialog';
import { errorMessage } from '../../errorMessage';
import { useClearProblemsMutation, useGetProblemsQuery } from '../../slices/adminApiSlice';

const when = (value) => new Date(value).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function ProblemsPage() {
  const query = useGetProblemsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [clear, { isLoading }] = useClearProblemsMutation();
  const [asking, setAsking] = useState(false);
  const rows = query.data ?? [];
  const confirm = async () => {
    try {
      await clear().unwrap();
      toast.success('The list is empty');
    } catch (error) {
      toast.error(errorMessage(error));
    }
    setAsking(false);
  };
  const columns = [
    { name: 'Problem', main: true, cell: (row) => <div className="max-w-xl"><p className="break-words font-semibold">{row.message}</p>{row.place && <p className="break-all text-sm text-muted">{row.place}</p>}</div> },
    { name: 'Where', cell: (row) => (row.source === 'website' ? 'Website' : 'Server') },
    { name: 'Times', cell: (row) => <span className="tabular-nums">{row.times}</span> },
    { name: 'Last seen', cell: (row) => <span className="whitespace-nowrap">{when(row.lastSeen)}</span> },
  ];
  return (
    <>
      <AdminTitle title="Problems" count={query.data && rows.length}>{rows.length > 0 && <button type="button" onClick={() => setAsking(true)} className="btn btn-outline">Clear list</button>}</AdminTitle>
      <p className="mb-5 max-w-2xl text-muted">Faults that customers ran into. New ones are also emailed to the shop email in Settings. Give this list to whoever looks after the website.</p>
      <AdminList label="Problems" query={query} rows={rows} columns={columns} empty="No problems. The shop is running well." />
      {asking && <ConfirmDialog title="Clear this list?" confirmLabel="Clear list" busy={isLoading} onConfirm={confirm} onClose={() => setAsking(false)}>Do this when the problems are fixed. One that comes back will be listed again.</ConfirmDialog>}
    </>
  );
}
