import { validate } from 'class-validator';
import { CreateAttendanceBatchDto, CreateAttendanceRecordDto, AttendanceStatus } from './create-attendance.dto';

describe('CreateAttendanceBatchDto', () => {
  const validUUID = '123e4567-e89b-12d3-a456-426614174000';

  it('should validate a valid batch', async () => {
    const batch = new CreateAttendanceBatchDto();
    batch.classId = validUUID;
    batch.date = '2023-10-27';
    
    const record = new CreateAttendanceRecordDto();
    record.studentId = validUUID;
    record.status = AttendanceStatus.PRESENT;
    
    batch.records = [record];

    const errors = await validate(batch);
    expect(errors.length).toBe(0);
  });

  it('should fail if classId is missing', async () => {
    const batch = new CreateAttendanceBatchDto();
    batch.date = '2023-10-27';
    batch.records = [];

    const errors = await validate(batch);
    expect(errors.length).toBeGreaterThan(0);
    // We expect classId to be one of the errors
    const errorProperties = errors.map(e => e.property);
    expect(errorProperties).toContain('classId');
  });

  it('should fail if date is invalid', async () => {
    const batch = new CreateAttendanceBatchDto();
    batch.classId = validUUID;
    batch.date = 'invalid-date';
    batch.records = [];

    const errors = await validate(batch);
    expect(errors.length).toBeGreaterThan(0);
    const errorProperties = errors.map(e => e.property);
    expect(errorProperties).toContain('date');
  });

  it('should fail if records are missing', async () => {
    const batch = new CreateAttendanceBatchDto();
    batch.classId = validUUID;
    batch.date = '2023-10-27';
    // records undefined

    const errors = await validate(batch);
    expect(errors.length).toBeGreaterThan(0);
  });
});
