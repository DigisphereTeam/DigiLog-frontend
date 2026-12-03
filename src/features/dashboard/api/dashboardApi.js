import { useQuery } from "@tanstack/react-query";
import axiosInstance from "../../../lib/axios";

const DASHBOARD_ENDPOINTS = {
  GET_DASHBOARD: "/dashboard/getdashboard",
  GET_TODAY_INTERN_ATTENDANCE: "/dashboard/today-intern-attendance",
};

export const getDashboard = async () => {
  const { data } = await axiosInstance.get(DASHBOARD_ENDPOINTS.GET_DASHBOARD);
  return data;
};

export const getTodayInternAttendance = async () => {
  const { data } = await axiosInstance.get(DASHBOARD_ENDPOINTS.GET_TODAY_INTERN_ATTENDANCE,);
  return data;
};

export const useDashboard = () => {
  return useQuery({
    queryKey: ["dashboard"],
    queryFn: getDashboard,
  });
};

export const useTodayInternAttendance = () => {
  return useQuery({
    queryKey: ["todayInternAttendance"],
    queryFn: getTodayInternAttendance,
  });
};