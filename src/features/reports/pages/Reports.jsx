import { useState, useMemo, useEffect, useRef } from "react";
import {
  FiCheckCircle,
  FiXCircle,
  FiClock,
  FiActivity,
  FiEye,
} from "react-icons/fi";

import { useReports } from "../api/reportsApi";
import { useAuth } from "../../auth/context/AuthContext";
import StudentAttendanceView from "./StudentAttendanceView";

import StatCard from "../../../components/StatCard/StatCard";
import DataTable from "../../../components/DataTable/DataTable";
import Avatar from "../../../components/Avatar/Avatar";
import Badge from "../../../components/Badge/Badge";
import TableToolbar from "../../../components/TableToolbar/TableToolbar";
import TablePagination from "../../../components/TablePagination/TablePagination";
import LoadingSpinner from "../../../components/LoadingSpinner/LoadingSpinner";

import "./Reports.css";

function useDebounce(value, delay = 600) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const formatYYYYMMDD = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
};

const getMonthBounds = (yearMonth) => {
  const [yearStr, monthStr] = (yearMonth || getCurrentMonth()).split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  return {
    minDate: formatYYYYMMDD(firstDay),
    maxDate: formatYYYYMMDD(lastDay),
  };
};

export default function Reports() {
  const { isCollegeAdmin } = useAuth();

  const currentMonth = getCurrentMonth();
  const { minDate: defaultMin, maxDate: defaultMax } =
    getMonthBounds(currentMonth);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [fromDate, setFromDate] = useState(defaultMin);
  const [toDate, setToDate] = useState(defaultMax);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const pageSize = 10;

  const debouncedSearch = useDebounce(searchQuery.trim(), 600);

  const activeRange = useMemo(() => {
    if (isCollegeAdmin) {
      // Free date range. Empty (cleared) dates are simply not sent.
      return {
        from_date: fromDate || undefined,
        to_date: toDate || undefined,
      };
    }
    const { minDate, maxDate } = getMonthBounds(selectedMonth);
    return { from_date: minDate, to_date: maxDate };
  }, [isCollegeAdmin, fromDate, toDate, selectedMonth]);

  const reportParams = useMemo(
    () => ({
      search: debouncedSearch,
      from_date: activeRange.from_date,
      to_date: activeRange.to_date,
    }),
    [debouncedSearch, activeRange.from_date, activeRange.to_date]
  );

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    error,
  } = useReports(reportParams);

  // Keep the last successful response so the page (and the search input)
  // never unmounts while a new search / date range is loading.
  const lastResponseRef = useRef(null);
  if (response) {
    lastResponseRef.current = response;
  }
  const currentResponse = response ?? lastResponseRef.current;

  const reportData = currentResponse?.data;
  const summary = reportData?.summary || {};
  const employees = reportData?.employees || [];

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, activeRange.from_date, activeRange.to_date]);

  const stats = {
    present: summary.present || 0,
    absent: summary.absent || 0,
    late: summary.late || 0,
    hours: summary.totalWorkingHours || "0.0",
  };

  const totalRecords = employees.length;
  const totalPages = Math.ceil(totalRecords / pageSize) || 1;

  const paginatedEmployees = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return employees.slice(startIndex, startIndex + pageSize);
  }, [employees, currentPage]);

  const columns = useMemo(() => {
    const baseColumns = [
      {
        key: "employeeName",
        header: "EMPLOYEE",
        render: (row) => (
          <div className="employee-info">
            <Avatar name={row.employeeName} size="small" />
            <span>{row.employeeName}</span>
          </div>
        ),
      },
      {
        key: "department",
        header: "DEPARTMENT",
        render: (row) => <Badge variant="info">{row.department}</Badge>,
      },
      { key: "present", header: "PRESENT" },
      { key: "late", header: "LATE" },
      { key: "absent", header: "ABSENT" },
      {
        key: "hours",
        header: "HRS",
        render: (row) => <strong>{row.hours}</strong>,
      },
    ];

    if (isCollegeAdmin) {
      baseColumns.push({
        key: "view",
        header: "VIEW",
        render: (row) => (
          <button
            type="button"
            className="toolbar-clear-button"
            onClick={() => setSelectedStudent(row)}
          >
            <FiEye />
          </button>
        ),
      });
    }

    return baseColumns;
  }, [isCollegeAdmin]);

  const exportColumns = useMemo(
    () => [
      { header: "Employee Name", accessor: "employeeName" },
      { header: "Department", accessor: "department" },
      { header: "Present", accessor: "present" },
      { header: "Late", accessor: "late" },
      { header: "Absent", accessor: "absent" },
      { header: "Working Hours", accessor: "hours" },
    ],
    []
  );

  // No min/max on the date inputs, so the picker can navigate to any
  // month or year (same as Attendance History).
  const toolbarFilters = useMemo(() => {
    if (isCollegeAdmin) {
      return [
        {
          type: "search",
          name: "search",
          placeholder: "Search employee...",
          col: 4,
        },
        { type: "date", name: "from_date", col: 3 },
        { type: "date", name: "to_date", col: 3 },
      ];
    }

    return [
      {
        type: "search",
        name: "search",
        placeholder: "Search employee...",
        col: 4,
      },
      {
        type: "month",
        name: "month",
        col: 4,
      },
    ];
  }, [isCollegeAdmin]);

  const toolbarValues = useMemo(() => {
    if (isCollegeAdmin) {
      return {
        search: searchQuery,
        from_date: fromDate,
        to_date: toDate,
      };
    }
    return {
      search: searchQuery,
      month: selectedMonth,
    };
  }, [isCollegeAdmin, searchQuery, fromDate, toDate, selectedMonth]);

  const handleToolbarChange = (name, value) => {
    if (name === "search") {
      setSearchQuery(value);
      return;
    }

    if (name === "month") {
      setSelectedMonth(value);
      return;
    }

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
    setSearchQuery("");
    if (isCollegeAdmin) {
      setFromDate(defaultMin);
      setToDate(defaultMax);
    } else {
      setSelectedMonth(getCurrentMonth());
    }
  };

  if (isCollegeAdmin && selectedStudent) {
    return (
      <StudentAttendanceView
        student={selectedStudent}
        dateRange={activeRange}
        onBack={() => setSelectedStudent(null)}
      />
    );
  }

  // Only block the page on the very first load (no data at all yet).
  if (isLoading && !currentResponse) {
    return <LoadingSpinner message="Loading Reports" fullPage />;
  }

  if (isError && !currentResponse) {
    return (
      <div className="reports-container">
        <div className="text-center py-5">
          Failed to load reports.
          <br />
          {error?.response?.data?.message || "Something went wrong."}
        </div>
      </div>
    );
  }

  return (
    <div className="reports-container">
      <div className="reports-header">
        <div>
          <h2>Reports</h2>
          <p className="sub-heading">
            {isCollegeAdmin
              ? "Attendance reports with employee search and date range"
              : "Monthly attendance reports with employee search"}
          </p>
        </div>
      </div>

      <div className="toolbar-section">
        <TableToolbar
          filters={toolbarFilters}
          values={toolbarValues}
          onChange={handleToolbarChange}
          onClear={handleClearFilters}
          showExport={Boolean(isCollegeAdmin)}
          exportData={employees}
          exportColumns={exportColumns}
          exportFileName={`attendance-report_${activeRange.from_date || "start"}_to_${activeRange.to_date || "end"}`}
        />
      </div>

      <div className={`reports-body ${isFetching ? "is-fetching" : ""}`}>
        <div className="metrics-grid">
          <StatCard
            title="Present"
            value={stats.present}
            icon={FiCheckCircle}
          />
          <StatCard title="Absent" value={stats.absent} icon={FiXCircle} />
          <StatCard title="Late" value={stats.late} icon={FiClock} />
          <StatCard
            title="Total Working Hours"
            value={stats.hours}
            icon={FiActivity}
          />
        </div>

        <div className="reports-data-grid">
          <div className="table-panel">
            <div className="table-content-area">
              <DataTable
                columns={columns}
                data={paginatedEmployees}
                rowKey="employeeId"
                emptyMessage={
                  isFetching
                    ? "Loading reports..."
                    : "No matching records found."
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