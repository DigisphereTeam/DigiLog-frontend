import { useState, useMemo, useEffect, useRef } from "react";
import { FiArrowLeft } from "react-icons/fi";

import { useAttendanceHistory } from "../api/reportsApi";
import { useAuth } from "../../auth/context/AuthContext";

import Button from "../../../components/Button/Button";
import DataTable from "../../../components/DataTable/DataTable";
import Badge from "../../../components/Badge/Badge";
import TableToolbar from "../../../components/TableToolbar/TableToolbar";
import TablePagination from "../../../components/TablePagination/TablePagination";
import LoadingSpinner from "../../../components/LoadingSpinner/LoadingSpinner";
import { formatToUTCTime } from "../../../utils/dateUtils";

const STATUS_BADGE_MAP = {
  PRESENT: { variant: "success", label: "Present" },
  LATE: { variant: "warning", label: "Late" },
  ABSENT: { variant: "danger", label: "Absent" },
};

const formatDayName = (dateStr) => {
  if (!dateStr) return "—";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleDateString("en-US", { weekday: "short" });
};

export default function StudentAttendanceView({
  student,
  dateRange,
  onBack,
}) {
  const { isCollegeAdmin } = useAuth();

  const initialFrom = dateRange?.from_date || "";
  const initialTo = dateRange?.to_date || "";

  const [fromDate, setFromDate] = useState(initialFrom);
  const [toDate, setToDate] = useState(initialTo);
  const [currentPage, setCurrentPage] = useState(1);

  const pageSize = 10;

  useEffect(() => {
    setFromDate(dateRange?.from_date || "");
    setToDate(dateRange?.to_date || "");
  }, [dateRange?.from_date, dateRange?.to_date]);

  const queryParams = useMemo(
    () => ({
      employee_id: student?.employeeId,
      from_date: fromDate || undefined,
      to_date: toDate || undefined,
    }),
    [student?.employeeId, fromDate, toDate]
  );

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
  } = useAttendanceHistory(queryParams);

  // Keep the last successful response so the page (and the date inputs)
  // never unmount while a new date range is loading.
  const lastResponseRef = useRef(null);
  if (response) {
    lastResponseRef.current = response;
  }
  const currentResponse = response ?? lastResponseRef.current;

  const records = useMemo(() => {
    const rawList = Array.isArray(currentResponse?.data)
      ? currentResponse.data
      : [];
    return rawList.map((item, idx) => ({
      ...item,
      _rowId: `${item.date}-${item.punchIn || idx}`,
    }));
  }, [currentResponse]);

  useEffect(() => {
    setCurrentPage(1);
  }, [fromDate, toDate]);

  const totalRecords = records.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedRecords = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return records.slice(startIndex, startIndex + pageSize);
  }, [records, currentPage]);

  const columns = useMemo(
    () => [
      {
        key: "date",
        header: "DATE",
        render: (row) => <strong>{row.date || "—"}</strong>,
      },
      {
        key: "day",
        header: "DAY",
        render: (row) => formatDayName(row.date),
      },
      {
        key: "status",
        header: "STATUS",
        render: (row) => {
          const key = String(row.status || "").toUpperCase();
          const meta = STATUS_BADGE_MAP[key] || {
            variant: "info",
            label: row.status || "Unknown",
          };
          return <Badge variant={meta.variant}>{meta.label}</Badge>;
        },
      },
      {
        key: "punchIn",
        header: "PUNCH IN",
        render: (row) => formatToUTCTime(row.punchIn),
      },
      {
        key: "punchOut",
        header: "PUNCH OUT",
        render: (row) => formatToUTCTime(row.punchOut),
      },
      {
        key: "workingHours",
        header: "WORKING HRS",
        render: (row) => <strong>{row.workingHours || "0h 00m"}</strong>,
      },
    ],
    []
  );

  const exportColumns = useMemo(
    () => [
      { header: "Date", accessor: "date" },
      { header: "Employee Name", accessor: "employeeName" },
      { header: "Department", accessor: "department" },
      { header: "College", accessor: "college" },
      { header: "Status", accessor: "status" },
      { header: "Punch In", accessor: "formattedPunchIn" },
      { header: "Punch Out", accessor: "formattedPunchOut" },
      { header: "Working Hours", accessor: "workingHours" },
    ],
    []
  );

  const exportRows = useMemo(
    () =>
      records.map((row) => ({
        date: row.date || "",
        employeeName: row.employeeName || student?.employeeName || "",
        department: row.department || student?.department || "",
        college: row.college || "",
        status: row.status || "",
        formattedPunchIn: formatToUTCTime(row.punchIn),
        formattedPunchOut: formatToUTCTime(row.punchOut),
        workingHours: row.workingHours || "0h 00m",
      })),
    [records, student]
  );

  // No min/max on the date inputs, so the picker can navigate to any
  // month or year. The range is kept valid in handleToolbarChange.
  const toolbarFilters = useMemo(
    () => [
      { type: "date", name: "from_date" },
      { type: "date", name: "to_date" },
    ],
    []
  );

  const toolbarValues = useMemo(
    () => ({
      from_date: fromDate,
      to_date: toDate,
    }),
    [fromDate, toDate]
  );

  const handleToolbarChange = (name, value) => {
    if (name === "from_date") {
      setFromDate(value);
      // If the new from date is after the to date, move the to date along
      if (value && toDate && toDate < value) {
        setToDate(value);
      }
      return;
    }

    if (name === "to_date") {
      setToDate(value);
      // If the new to date is before the from date, move the from date along
      if (value && fromDate && fromDate > value) {
        setFromDate(value);
      }
    }
  };

  // Page reset is handled by the useEffect above.
  const handleClearFilters = () => {
    setFromDate(initialFrom);
    setToDate(initialTo);
  };

  const headerInfo = records[0] || student || {};

  // Only block the page on the very first load (no data at all yet).
  if (isLoading && !currentResponse) {
    return <LoadingSpinner message="Loading Attendance History..." fullPage />;
  }

  return (
    <div className="reports-container">
      <div className="department-content-header">
        <div>
          <h1>{headerInfo.employeeName || "Attendance History"}</h1>
          <p>
            {[headerInfo.department, headerInfo.college]
              .filter(Boolean)
              .join(" • ")}
          </p>
        </div>

        <Button icon={FiArrowLeft} onClick={onBack}>
          Back
        </Button>
      </div>

      <div className="toolbar-section">
        <TableToolbar
          filters={toolbarFilters}
          values={toolbarValues}
          onChange={handleToolbarChange}
          onClear={handleClearFilters}
          showExport={Boolean(isCollegeAdmin)}
          exportData={exportRows}
          exportColumns={exportColumns}
          exportFileName={`${(headerInfo.employeeName || "student")
            .toLowerCase()
            .replace(/\s+/g, "-")}_attendance_${fromDate || "start"}_to_${toDate || "end"}`}
        />
      </div>

      {isError && (
        <div className="text-center py-3">
          {error?.response?.data?.message ||
            "Unable to fetch attendance history."}
        </div>
      )}

      <div className={`reports-body ${isFetching ? "is-fetching" : ""}`}>
        <div className="reports-data-grid">
          <div className="table-panel">
            <div className="table-content-area">
              <DataTable
                columns={columns}
                data={paginatedRecords}
                rowKey="_rowId"
                emptyMessage={
                  isFetching
                    ? "Loading attendance..."
                    : "No attendance history found for this period."
                }
              />
            </div>

            {totalRecords > 0 && (
              <TablePagination
                page={currentPage}
                totalPages={totalPages}
                totalRecords={totalRecords}
                pageSize={pageSize}
                onPrevious={() =>
                  setCurrentPage((prev) => Math.max(prev - 1, 1))
                }
                onNext={() =>
                  setCurrentPage((prev) => Math.min(prev + 1, totalPages))
                }
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}