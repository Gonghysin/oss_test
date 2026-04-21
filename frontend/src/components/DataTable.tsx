import { useState, useEffect, useCallback, useRef } from "react";
import { AgGridReact } from "ag-grid-react";
import {
  ClientSideRowModelModule,
  PaginationModule,
  TextFilterModule,
  NumberFilterModule,
  DateFilterModule,
  CsvExportModule,
} from "ag-grid-community";
import type { ColDef } from "ag-grid-community";
import { listSubmissions, deleteSubmission, getDownloadUrl } from "../api/client";
import type { Submission } from "../types";
import {
  Download,
  Trash2,
  RefreshCw,
  FileSpreadsheet,
  Search,
} from "lucide-react";

interface DataTableProps {
  onLogout: () => void;
}

export default function DataTable({ onLogout }: DataTableProps) {
  const [rowData, setRowData] = useState<Submission[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [loading, setLoading] = useState(false);
  const [filterName, setFilterName] = useState("");
  const [filterStudentId, setFilterStudentId] = useState("");
  const [filterStart, setFilterStart] = useState("");
  const [filterEnd, setFilterEnd] = useState("");
  const gridRef = useRef<AgGridReact>(null);

  const fetchData = useCallback(
    async (currentPage: number) => {
      setLoading(true);
      try {
        const params: Record<string, string> = {
          page: String(currentPage),
          page_size: String(pageSize),
        };
        if (filterName) params.name = filterName;
        if (filterStudentId) params.student_id = filterStudentId;
        if (filterStart) params.start_date = filterStart;
        if (filterEnd) params.end_date = filterEnd;

        const res = await listSubmissions(params);
        setRowData(res.items);
        setTotal(res.total);
        setPage(res.page);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "加载失败");
      } finally {
        setLoading(false);
      }
    },
    [filterName, filterStudentId, filterStart, filterEnd, pageSize]
  );

  useEffect(() => {
    fetchData(1);
  }, [fetchData]);

  const handleDelete = useCallback(
    async (id: string) => {
      if (!confirm("确定删除这条记录吗？")) return;
      try {
        await deleteSubmission(id);
        fetchData(page);
      } catch (err: unknown) {
        alert(err instanceof Error ? err.message : "删除失败");
      }
    },
    [fetchData, page]
  );

  const handleDownload = useCallback(async (id: string) => {
    try {
      const res = await getDownloadUrl(id);
      window.open(res.download_url, "_blank");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "下载失败");
    }
  }, []);

  const handleExport = useCallback(() => {
    if (gridRef.current?.api) {
      gridRef.current.api.exportDataAsCsv({
        fileName: `submissions_${new Date().toISOString().slice(0, 10)}.csv`,
      });
    }
  }, []);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  const columnDefs: ColDef<Submission>[] = [
    {
      field: "name",
      headerName: "姓名",
      filter: "agTextColumnFilter",
      sortable: true,
      minWidth: 120,
    },
    {
      field: "student_id",
      headerName: "学号",
      filter: "agTextColumnFilter",
      sortable: true,
      minWidth: 120,
    },
    {
      field: "file_name",
      headerName: "文件名",
      filter: "agTextColumnFilter",
      sortable: true,
      minWidth: 200,
    },
    {
      field: "file_size",
      headerName: "大小",
      sortable: true,
      minWidth: 100,
      valueFormatter: (p) => formatSize(p.value),
    },
    {
      field: "file_type",
      headerName: "类型",
      filter: "agTextColumnFilter",
      minWidth: 150,
    },
    {
      field: "submitted_at",
      headerName: "提交时间",
      filter: "agDateColumnFilter",
      sortable: true,
      minWidth: 180,
      valueFormatter: (p) => {
        const d = new Date(p.value);
        // 转东八区时间
        const cn = new Date(d.getTime() + 8 * 60 * 60 * 1000);
        return cn.toLocaleString("zh-CN", {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "UTC",
        });
      },
    },
    {
      headerName: "操作",
      minWidth: 160,
      sortable: false,
      filter: false,
      cellRenderer: (p: { data: Submission }) => (
        <div className="flex items-center gap-3 py-1">
          <button
            onClick={() => handleDownload(p.data.id)}
            className="flex items-center gap-1 text-blue-600 hover:text-blue-800 text-sm cursor-pointer"
          >
            <Download size={14} />
            下载
          </button>
          <button
            onClick={() => handleDelete(p.data.id)}
            className="flex items-center gap-1 text-red-600 hover:text-red-800 text-sm cursor-pointer"
          >
            <Trash2 size={14} />
            删除
          </button>
        </div>
      ),
    },
  ];

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="w-full">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="按姓名筛选"
            value={filterName}
            onChange={(e) => setFilterName(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="按学号筛选"
            value={filterStudentId}
            onChange={(e) => setFilterStudentId(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="date"
            value={filterStart}
            onChange={(e) => setFilterStart(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="date"
            value={filterEnd}
            onChange={(e) => setFilterEnd(e.target.value)}
            className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => fetchData(1)}
            className="flex items-center gap-1 bg-blue-600 text-white rounded-lg px-3 py-1.5 text-sm hover:bg-blue-700 transition-colors"
          >
            <Search size={14} />
            查询
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExport}
            className="flex items-center gap-1 bg-green-600 text-white rounded-lg px-3 py-1.5 text-sm hover:bg-green-700 transition-colors"
          >
            <FileSpreadsheet size={14} />
            导出 CSV
          </button>
          <button
            onClick={() => fetchData(page)}
            className="flex items-center gap-1 bg-gray-100 text-gray-700 rounded-lg px-3 py-1.5 text-sm hover:bg-gray-200 transition-colors"
          >
            <RefreshCw size={14} />
            刷新
          </button>
          <button
            onClick={onLogout}
            className="flex items-center gap-1 bg-gray-900 text-white rounded-lg px-3 py-1.5 text-sm hover:bg-gray-800 transition-colors"
          >
            退出登录
          </button>
        </div>
      </div>

      <div className="ag-theme-alpine" style={{ height: 560, width: "100%" }}>
        <AgGridReact
          ref={gridRef}
          rowData={rowData}
          columnDefs={columnDefs}
          modules={[
            ClientSideRowModelModule,
            PaginationModule,
            TextFilterModule,
            NumberFilterModule,
            DateFilterModule,
            CsvExportModule,
          ]}
          pagination={false}
          defaultColDef={{
            resizable: true,
            filter: true,
            sortable: true,
          }}
          loading={loading}
        />
      </div>

      <div className="flex items-center justify-between mt-4">
        <span className="text-sm text-gray-500">
          共 {total} 条记录，第 {page} / {totalPages || 1} 页
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData(page - 1)}
            disabled={page <= 1}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            上一页
          </button>
          <button
            onClick={() => fetchData(page + 1)}
            disabled={page >= totalPages}
            className="px-3 py-1.5 rounded-lg border border-gray-300 text-sm hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            下一页
          </button>
        </div>
      </div>
    </div>
  );
}
