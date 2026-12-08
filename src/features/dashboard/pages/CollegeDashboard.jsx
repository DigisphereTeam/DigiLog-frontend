import { useEffect, useMemo } from "react";
import { FaFingerprint } from "react-icons/fa";
import toast from "react-hot-toast";
import { useTodayInternAttendance } from "../api/dashboardApi";
import Avatar from "../../../components/Avatar/Avatar";
import LoadingSpinner from "../../../components/LoadingSpinner/LoadingSpinner";
import "./CollegeDashboard.css";

const TARGET_HOURS = 300;
const TARGET_MINUTES = TARGET_HOURS * 60;

const formatPunchTime = (isoString) => {
  if (!isoString) return "--:--";

  const time = isoString.split("T")[1]?.split(".")[0];

  if (!time) return "--:--";

  const [hours, minutes] = time.split(":");

  const hour = Number(hours);
  if (Number.isNaN(hour) || hour < 0 || hour > 23) return "--:--";

  const period = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;

  return `${String(formattedHour).padStart(2, "0")}:${minutes} ${period}`;
};

const parseDurationToMinutes = (durationStr) => {
  if (!durationStr || typeof durationStr !== "string") return 0;
  const parts = durationStr.split(":").map(Number);
  const hours = Number.isFinite(parts[0]) ? parts[0] : 0;
  const minutes = Number.isFinite(parts[1]) ? parts[1] : 0;
  const seconds = Number.isFinite(parts[2]) ? parts[2] : 0;
  return hours * 60 + minutes + seconds / 60;
};

const formatWorkedLabel = (totalMinutes) => {
  const roundedMinutes = Math.round(totalMinutes);
  const hours = Math.floor(roundedMinutes / 60);
  const mins = roundedMinutes % 60;
  return `${hours}h ${String(mins).padStart(2, "0")}m`;
};

const CollgeDashboard = () => {
  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useTodayInternAttendance();

  useEffect(() => {
    if (isError) {
      toast.error(
        error?.response?.data?.message ||
          "Failed to load today's intern attendance.",
      );
    }
  }, [isError, error]);


  const punchActivity = useMemo(
    () =>
      (response?.today_attendance || []).map((item) => ({
        id: item.employee_id,
        employeeName: item.employee_name,
        designation: item.designation || "—",
        punchInTime: formatPunchTime(item.punch_in),
        status: item.attendance_status || "Present",
      })),
    [response],
  );

  const workingHoursList = useMemo(
    () =>
      (response?.total_duration || []).map((member) => {
        const workedMinutes = parseDurationToMinutes(member.total_duration);
        const progressPercent = Math.min(
          100,
          Math.max(0, (workedMinutes / TARGET_MINUTES) * 100),
        );

        return {
          id: member.employee_id,
          employeeName: member.employee_name,
          designation: member.designation || "—",
          workedLabel: formatWorkedLabel(workedMinutes),
          targetLabel: `of ${TARGET_HOURS}h`,
          progressPercent,
        };
      }),
    [response],
  );

  if (isLoading) {
    return <LoadingSpinner message="Loading Dashboard data" fullPage />;
  }

  if (isError) {
    return (
      <div className="dashboard-view container-fluid">
        <div className="card-box">Failed to fetch intern attendance data.</div>
      </div>
    );
  }

  return (
    <div className="dashboard-view container-fluid">
      <div className="department-content-header mb-2">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back 👋! Here is your daily Interns attendance summary.</p>
        </div>
      </div>

      <div className="row g-4 align-items-start">
        {/* LEFT SECTION: TODAY'S PUNCH ACTIVITY */}
        <div className="col-12 col-lg-6">
          <div className="card-box">
            <div className="panel-header">
              <h3 className="card-heading">Today&apos;s Punch Activity</h3>
              <span className="live-badge">
                <FaFingerprint /> Live Feed
              </span>
            </div>

            <div className="punch-feed">
              {punchActivity.length > 0 ? (
                punchActivity.map((item, idx) => (
                  <div key={`${item.id}-${idx}`} className="punch-item">
                    <Avatar name={item.employeeName} size="small" />

                    <div className="punch-info">
                      <strong>{item.employeeName}</strong>
                      <p>
                        {item.designation} &bull; {item.punchInTime}
                      </p>
                    </div>

                    <span
                      className={`punch-status-badge badge-${item.status
                        .toLowerCase()
                        .replace(/\s+/g, "-")}`}
                    >
                      {item.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="card-subtext">No punch activity available.</p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT SECTION: TOTAL WORKING HOURS */}
        <div className="col-12 col-lg-6">
          <div className="card-box">
            <div className="panel-header">
              <h3 className="card-heading">Total Working Hours</h3>
              <span className="total-pill">Total</span>
            </div>

            <div className="working-hours-list">
              {workingHoursList.length > 0 ? (
                workingHoursList.map((member) => (
                  <div key={member.id} className="working-hour-row">
                    <Avatar name={member.employeeName} size="small" />

                    <div className="working-hour-middle">
                      <div className="working-hour-top">
                        <div className="working-hour-person">
                          <strong>{member.employeeName}</strong>
                          <p>{member.designation}</p>
                        </div>

                        <div className="working-hour-metrics">
                          <strong className="worked-time">
                            {member.workedLabel}
                          </strong>
                          <span className="target-time">
                            {member.targetLabel}
                          </span>
                        </div>
                      </div>

                      <div
                        className="progress-track"
                        role="progressbar"
                        aria-valuenow={Math.round(member.progressPercent)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${member.employeeName} working hours progress`}
                      >
                        <div
                          className="progress-fill"
                          style={{ width: `${member.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="card-subtext">No working hours data available.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CollgeDashboard;