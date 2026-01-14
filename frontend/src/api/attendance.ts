import apiClient, { handleApiError } from './client';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  student?: {
    id: string;
    firstName: string;
    lastName: string;
    studentNumber: string;
    classId?: string;
    grade?: string;
  };
  date: string;
  status: AttendanceStatus;
  reason?: string;
  checkInTime?: string;
  checkOutTime?: string;
  expectedCheckInTime?: string;
  isScanned: boolean;
  dayClosed: boolean;
  recordedById: string;
  recordedBy?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecordAttendanceDto {
  studentId: string;
  date: string; // ISO date string
  status: AttendanceStatus;
  reason?: string;
  notes?: string;
}

export interface MarkExcusedDto {
  studentId: string;
  date: string; // ISO date string
  reason: string;
}

export interface ScanInDto {
  cardNumber: string;
  expectedCheckInTime?: string;
}

export interface ScanOutDto {
  cardNumber: string;
}

export interface CloseDayDto {
  classId?: string;
  expectedCheckInTime?: string;
}

export interface AutoCheckOutDto {
  checkOutTime?: string;
}

export interface AttendanceBatchDto {
  classId: string;
  date: string; // ISO date string
  records: Array<{
    studentId: string;
    status: AttendanceStatus;
    remarks?: string;
  }>;
}

export interface AttendanceStats {
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
  presentPercentage?: number;
}

export interface AttendanceTrends {
  stats: AttendanceStats;
  dailyBreakdown?: Array<{
    date: string;
    status: AttendanceStatus;
  }>;
}

export interface ConsecutiveAbsence {
  studentId: string;
  count: number;
}

export const attendanceApi = {
  // Record attendance (single)
  recordAttendance: async (data: RecordAttendanceDto): Promise<AttendanceRecord> => {
    try {
      const response = await apiClient.post('/attendance/records', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Mark attendance register (batch)
  registerBatch: async (data: AttendanceBatchDto): Promise<AttendanceRecord[]> => {
    try {
      const response = await apiClient.post('/attendance/register', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get attendance register for class and date
  getBatch: async (classId: string, date: string): Promise<AttendanceRecord[]> => {
    try {
      const response = await apiClient.get('/attendance/register', {
        params: { classId, date },
      });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get daily attendance statistics
  getDailyStats: async (date: string, classId?: string): Promise<AttendanceStats> => {
    try {
      const response = await apiClient.get('/attendance/stats/daily', {
        params: { date, classId },
      });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get students with consecutive absences
  getConsecutiveTrends: async (threshold?: number): Promise<ConsecutiveAbsence[]> => {
    try {
      const response = await apiClient.get('/attendance/stats/trends', {
        params: { threshold },
      });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get student attendance records
  getStudentAttendance: async (
    studentId: string,
    startDate?: string,
    endDate?: string
  ): Promise<AttendanceRecord[]> => {
    try {
      const params: Record<string, string> = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const response = await apiClient.get(`/attendance/students/${studentId}/records`, { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get class attendance
  getClassAttendance: async (classId: string, date: string): Promise<AttendanceRecord[]> => {
    try {
      const response = await apiClient.get(`/attendance/classes/${classId}/records`, {
        params: { date },
      });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Get attendance trends
  getAttendanceTrends: async (studentId: string, days?: number): Promise<AttendanceTrends> => {
    try {
      const params = days ? { days: days.toString() } : {};
      const response = await apiClient.get(`/attendance/students/${studentId}/trends`, { params });
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Scan in
  scanIn: async (data: ScanInDto): Promise<AttendanceRecord> => {
    try {
      const response = await apiClient.post('/attendance/scan-in', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Scan out
  scanOut: async (data: ScanOutDto): Promise<AttendanceRecord> => {
    try {
      const response = await apiClient.post('/attendance/scan-out', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Mark excused
  markExcused: async (data: MarkExcusedDto): Promise<AttendanceRecord> => {
    try {
      const response = await apiClient.post('/attendance/excused', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Close day
  closeDay: async (data: CloseDayDto): Promise<{ message: string; absentCount: number }> => {
    try {
      const response = await apiClient.post('/attendance/close-day', data);
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },

  // Auto checkout
  autoCheckOut: async (data?: AutoCheckOutDto): Promise<{ message: string; count: number }> => {
    try {
      const response = await apiClient.post('/attendance/auto-checkout', data || {});
      return response.data;
    } catch (error) {
      throw handleApiError(error);
    }
  },
};
