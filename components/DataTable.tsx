import React, { useState, useEffect } from 'react';
import { ChevronDoubleLeftIcon, ChevronDoubleRightIcon } from './icons/Icons';

// A helper type for sort configuration
export type SortConfig<T> = {
  key: keyof T;
  direction: 'ascending' | 'descending';
} | null;

// Column definition
export interface ColumnDef<T> {
  accessorKey: keyof T;
  header: string;
  cell: (info: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  sortConfig: SortConfig<T>;
  setSortConfig: (config: SortConfig<T>) => void;
  renderActions: (item: T) => React.ReactNode;
  itemsPerPage?: number;
}

const DataTable = <T extends { id: string }>(
    { data, columns, sortConfig, setSortConfig, renderActions, itemsPerPage = 10 }: DataTableProps<T>
) => {
  const [currentPage, setCurrentPage] = useState(1);

  // Reset to first page when data length changes (e.g. searching)
  useEffect(() => {
    setCurrentPage(1);
  }, [data.length]);

  const requestSort = (key: keyof T) => {
    let direction: 'ascending' | 'descending' = 'ascending';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'ascending') {
      direction = 'descending';
    }
    setSortConfig({ key, direction });
  };

  const getSortIndicator = (key: keyof T) => {
    if (!sortConfig || sortConfig.key !== key) {
      return null;
    }
    return sortConfig.direction === 'ascending' ? ' ▲' : ' ▼';
  };

  const totalPages = Math.ceil(data.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedData = data.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
      if (page >= 1 && page <= totalPages) {
          setCurrentPage(page);
      }
  };
  
  return (
    <div className="bg-white border border-medium rounded-2xl shadow-lg flex flex-col">
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm text-left text-slate-600">
          <thead className="text-xs text-primary uppercase bg-transparent border-b border-medium">
            <tr>
              {columns.map((column) => (
                <th
                  key={String(column.accessorKey)}
                  scope="col"
                  className="px-6 py-3 cursor-pointer font-semibold select-none"
                  onClick={() => requestSort(column.accessorKey)}
                >
                  <div className="flex items-center">
                    {column.header}
                    <span className="ml-1 w-4">{getSortIndicator(column.accessorKey)}</span>
                  </div>
                </th>
              ))}
              <th scope="col" className="px-6 py-3 text-right font-semibold">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedData.length > 0 ? (
              paginatedData.map((item) => (
                <tr key={item.id} className="border-b border-medium hover:bg-slate-50 last:border-0 transition-colors">
                  {columns.map((column) => (
                    <td key={String(column.accessorKey)} className="px-6 py-4">
                      {column.cell(item)}
                    </td>
                  ))}
                  <td className="px-6 py-4 text-right">
                    {renderActions(item)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length + 1} className="text-center py-8 text-slate-400">
                  No records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between p-4 border-t border-medium">
          <div className="text-sm text-slate-500">
            Showing <span className="font-medium">{startIndex + 1}</span> to <span className="font-medium">{Math.min(startIndex + itemsPerPage, data.length)}</span> of <span className="font-medium">{data.length}</span> results
          </div>
          <div className="flex items-center space-x-2">
            <button
                onClick={() => handlePageChange(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <ChevronDoubleLeftIcon className="w-4 h-4" />
            </button>
            <div className="flex space-x-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum = i + 1;
                    if (totalPages > 5) {
                        if (currentPage > 3 && currentPage < totalPages - 2) {
                            pageNum = currentPage - 2 + i;
                        } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                        }
                    }
                    return (
                         <button
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            className={`px-3 py-1 rounded-lg text-sm font-medium transition-colors ${
                                currentPage === pageNum 
                                ? 'bg-accent text-white shadow-sm' 
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            {pageNum}
                        </button>
                    );
                })}
            </div>
            <button
                onClick={() => handlePageChange(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                <ChevronDoubleRightIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataTable;