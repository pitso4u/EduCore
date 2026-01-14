import React, { useState, useEffect } from 'react';
import { Table, TableColumn } from '../ui/Table';
import { Button } from '../ui/Button';
import { Select } from '../ui/Select';
import { AttendanceStatus } from '../../api/attendance';
import './RegisterGrid.css';

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  studentNumber?: string;
}

interface RegisterEntry {
  studentId: string;
  status: AttendanceStatus;
  remarks?: string;
}

interface RegisterGridProps {
  students: Student[];
  initialRecords?: Record<string, { status: AttendanceStatus; remarks?: string }>;
  onSave: (records: RegisterEntry[]) => void;
  isSaving?: boolean;
}

export const RegisterGrid: React.FC<RegisterGridProps> = ({
  students,
  initialRecords = {},
  onSave,
  isSaving = false,
}) => {
  const [gridData, setGridData] = useState<Record<string, RegisterEntry>>({});

  useEffect(() => {
    const initialGrid: Record<string, RegisterEntry> = {};
    students.forEach((student) => {
      initialGrid[student.id] = {
        studentId: student.id,
        status: initialRecords[student.id]?.status || 'PRESENT',
        remarks: initialRecords[student.id]?.remarks || '',
      };
    });
    setGridData(initialGrid);
  }, [students, initialRecords]);

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setGridData((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], status },
    }));
  };

  const handleRemarksChange = (studentId: string, remarks: string) => {
    setGridData((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks },
    }));
  };

  const markAllPresent = () => {
    setGridData((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((id) => {
        next[id] = { ...next[id], status: 'PRESENT' };
      });
      return next;
    });
  };

  const handleSave = () => {
    onSave(Object.values(gridData));
  };

  const columns: TableColumn<Student>[] = [
    {
      key: 'name',
      header: 'Student Name',
      render: (student) => `${student.firstName} ${student.lastName}`,
    },
    {
      key: 'status',
      header: 'Status',
      render: (student) => (
        <Select
          value={gridData[student.id]?.status || 'PRESENT'}
          onChange={(e) => handleStatusChange(student.id, e.target.value as AttendanceStatus)}
          options={[
            { value: 'PRESENT', label: 'Present' },
            { value: 'ABSENT', label: 'Absent' },
            { value: 'LATE', label: 'Late' },
            { value: 'EXCUSED', label: 'Excused' },
          ]}
        />
      ),
    },
    {
      key: 'remarks',
      header: 'Remarks',
      render: (student) => (
        <input
          type="text"
          className="register-remarks-input"
          value={gridData[student.id]?.remarks || ''}
          onChange={(e) => handleRemarksChange(student.id, e.target.value)}
          placeholder="Optional notes..."
        />
      ),
    },
  ];

  return (
    <div className="register-grid-container">
      <div className="register-grid-actions">
        <Button variant="outline" onClick={markAllPresent} disabled={isSaving}>
          Mark All Present
        </Button>
        <Button onClick={handleSave} loading={isSaving}>
          Save Register
        </Button>
      </div>
      <Table
        data={students}
        columns={columns}
        keyExtractor={(s) => s.id}
        loading={false}
      />
    </div>
  );
};
