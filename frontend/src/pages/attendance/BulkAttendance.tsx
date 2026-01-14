import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { identityApi } from '../../api/identity';
import { attendanceApi, AttendanceBatchDto, AttendanceStatus } from '../../api/attendance';
import { useToast } from '../../utils/toast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { RegisterGrid } from '../../components/attendance/RegisterGrid';
import './BulkAttendance.css';

export default function BulkAttendance() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [classFilter, setClassFilter] = useState('');

  // Fetch learners
  const { data: learners = [], isLoading: learnersLoading } = useQuery({
    queryKey: ['learners'],
    queryFn: () => identityApi.getAllLearners(),
  });

  // Fetch existing attendance for the selected class and date
  const { data: existingRecords = [], isLoading: recordsLoading } = useQuery({
    queryKey: ['attendance', 'batch', classFilter, selectedDate],
    queryFn: () => attendanceApi.getBatch(classFilter, selectedDate),
    enabled: !!classFilter && !!selectedDate,
  });

  const recordMutation = useMutation({
    mutationFn: (data: AttendanceBatchDto) => attendanceApi.registerBatch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['attendance'] });
      showToast('Attendance register saved successfully!', 'success');
    },
    onError: (error: any) => {
      showToast(error.message || 'Failed to record attendance', 'error');
    },
  });

  // Filter learners by class
  const filteredLearners = useMemo(() => {
    return classFilter
      ? learners.filter((l) => l.metadata?.classId === classFilter)
      : [];
  }, [learners, classFilter]);

  // Get unique classes
  const classes = useMemo(() => {
    return Array.from(
      new Set(learners.map((l) => l.metadata?.classId).filter(Boolean))
    ).sort();
  }, [learners]);

  const classOptions = [
    { value: '', label: 'Select a Class' },
    ...classes.map((c) => ({ value: c, label: c })),
  ];

  // Map existing records to a lookup object for RegisterGrid
  const initialRecordsMap = useMemo(() => {
    const map: Record<string, { status: AttendanceStatus; remarks?: string }> = {};
    existingRecords.forEach((record) => {
      map[record.studentId] = {
        status: record.status,
        remarks: record.notes,
      };
    });
    return map;
  }, [existingRecords]);

  const handleSaveRegister = async (records: any[]) => {
    if (!classFilter) {
      showToast('Please select a class first', 'error');
      return;
    }

    const batchData: AttendanceBatchDto = {
      classId: classFilter,
      date: selectedDate,
      records: records.map(r => ({
        studentId: r.studentId,
        status: r.status,
        remarks: r.remarks,
      })),
    };

    await recordMutation.mutateAsync(batchData);
  };

  const isLoading = learnersLoading || (classFilter && recordsLoading);

  return (
    <div className="bulk-attendance-page">
      <div className="page-header">
        <div>
          <Button variant="outline" onClick={() => navigate('/attendance')}>
            ← Back to Dashboard
          </Button>
          <h1>Class Attendance Register</h1>
          <p>Mark daily attendance for a specific class</p>
        </div>
      </div>

      <Card>
        <div className="bulk-filters">
          <div className="filter-group">
            <Input
              label="Date"
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
          <div className="filter-group">
            <Select
              label="Class"
              options={classOptions}
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
            />
          </div>
        </div>

        {classFilter && !isLoading && filteredLearners.length > 0 && (
          <div className="register-container">
            <RegisterGrid
              students={filteredLearners}
              initialRecords={initialRecordsMap}
              onSave={handleSaveRegister}
              isSaving={recordMutation.isPending}
            />
          </div>
        )}

        {classFilter && !isLoading && filteredLearners.length === 0 && (
          <div className="bulk-placeholder">
            <p>No students found in class {classFilter}.</p>
          </div>
        )}

        {!classFilter && (
          <div className="bulk-placeholder">
            <p>Select a class to load the attendance register.</p>
          </div>
        )}

        {isLoading && (
          <div className="bulk-loading">
            <Spinner size="large" />
            <p>Loading class data...</p>
          </div>
        )}
      </Card>
    </div>
  );
}
