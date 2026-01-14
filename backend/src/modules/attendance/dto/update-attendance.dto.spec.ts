import { validate } from 'class-validator';
import { UpdateAttendanceDto } from './update-attendance.dto';
import { AttendanceStatus } from '../entities/attendance-record.entity';

describe('UpdateAttendanceDto', () => {
  it('should validate a valid update', async () => {
    const dto = new UpdateAttendanceDto();
    dto.status = AttendanceStatus.LATE;
    dto.remarks = 'Bus delay';

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail if status is invalid', async () => {
    const dto = new UpdateAttendanceDto();
    // @ts-ignore
    dto.status = 'INVALID_STATUS';

    const errors = await validate(dto);
    expect(errors.length).toBeGreaterThan(0);
    const errorProperties = errors.map(e => e.property);
    expect(errorProperties).toContain('status');
  });
});
