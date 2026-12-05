import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../../../lib/axios";

const REPORTS_ENDPOINTS = {
  GET_REPORTS: "/dashboard/reports",
  GET_ATTENDANCE_HISTORY: "/dashboard/attendencehistory",
};

export const getReports = async (params = {}) => {
  const { data } = await axiosInstance.get(REPORTS_ENDPOINTS.GET_REPORTS, {
    params,
  });

  return data;
};

export const useReports = (params = {}) => {
  return useQuery({
    queryKey: ["reports", params],
    queryFn: () => getReports(params),
  });
};

export const getAttendanceHistory = async (params = {}) => {
  const { data } = await axiosInstance.get(
    REPORTS_ENDPOINTS.GET_ATTENDANCE_HISTORY,
    {
      params,
    }
  );

  return data;
};

export const useAttendanceHistory = (params = {}) => {
  return useQuery({
    queryKey: ["attendance-history", params],
    queryFn: () => getAttendanceHistory(params),
    enabled: Boolean(params?.employee_id),
  });
};