import { errorMessage } from '../../errorMessage';
import { EmptyState, ErrorState, Loading } from '../ui/States';

// A table on computers. On phones each row becomes a card, with the column name beside each value.
// columns: [{ name, cell: (row) => content, main }]. The main column is the title of the card.
export default function AdminList({ label, query, rows, columns, empty }) {
  if (query.isLoading) return <Loading />;
  if (query.error && !query.data) return <ErrorState title={`${label} did not load`} message={errorMessage(query.error)} onRetry={query.refetch} />;
  if (rows.length === 0) return <EmptyState title={empty} />;
  return (
    <table role="table" className="w-full text-left max-md:block">
      <caption className="sr-only">{label}</caption>
      <thead role="rowgroup" className="max-md:sr-only">
        <tr role="row" className="border-b-2">{columns.map(({ name }) => <th key={name} role="columnheader" scope="col" className="px-3 py-3 first:pl-0">{name}</th>)}</tr>
      </thead>
      <tbody role="rowgroup" className="max-md:grid max-md:gap-3">
        {rows.map((row) => (
          <tr key={row.id} role="row" className="border-b max-md:panel max-md:block max-md:p-4">
            {columns.map(({ name, cell, main }) => (
              <td key={name} role="cell" className={`px-3 py-3 first:pl-0 max-md:p-0 ${main ? 'max-md:mb-2' : 'max-md:flex max-md:items-center max-md:justify-between max-md:gap-4 max-md:py-1'}`}>
                {!main && <span aria-hidden="true" className="text-sm text-muted md:hidden">{name}</span>}
                {cell(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const AdminTitle = ({ title, count, children }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <h1 className="text-2xl sm:text-3xl">{title}{count !== undefined && <span className="ml-3 text-lg font-normal tracking-normal text-muted">{count}</span>}</h1>
    <div className="flex flex-wrap gap-3">{children}</div>
  </div>
);
