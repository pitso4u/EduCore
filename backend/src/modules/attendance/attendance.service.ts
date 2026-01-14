import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Equal, In, DataSource } from 'typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Student } from './entities/student.entity';
import { AttendanceRecord, AttendanceStatus } from './entities/attendance-record.entity';
import { MessagingService } from '../../core/messaging/messaging.service';
import { MessageType, MessagePriority, MessageAudience } from '../../core/messaging/entities/message.entity';
import { StudentCardService } from '../student-card/student-card.service';
import { CreateAttendanceBatchDto } from './dto/create-attendance.dto';

@Injectable()
export class AttendanceService {
  private readonly logger = new Logger(AttendanceService.name);
  // Default check-in time (08:00 AM) - can be made configurable later
  private readonly DEFAULT_CHECK_IN_TIME = '08:00:00';
  // Default check-out time (15:00 PM / 3:00 PM) - can be made configurable later
  private readonly DEFAULT_CHECK_OUT_TIME = '15:00:00';

  constructor(
    @InjectRepository(Student)
    private studentRepository: Repository<Student>,
    @InjectRepository(AttendanceRecord)
    private attendanceRepository: Repository<AttendanceRecord>,
    private messagingService: MessagingService,
    private studentCardService: StudentCardService,
    private eventEmitter: EventEmitter2,
    private dataSource: DataSource,
  ) {}

  async markRegister(batch: CreateAttendanceBatchDto, recordedById: string): Promise<AttendanceRecord[]> {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    const savedRecords: AttendanceRecord[] = [];
    const date = new Date(batch.date);
    date.setHours(0, 0, 0, 0);

    try {
      for (const recordDto of batch.records) {
        let attendanceRecord = await queryRunner.manager.findOne(AttendanceRecord, {
          where: {
            studentId: recordDto.studentId,
            date: Equal(date),
          },
        });

        if (attendanceRecord) {
          attendanceRecord.status = recordDto.status;
          if (recordDto.remarks) attendanceRecord.notes = recordDto.remarks;
          attendanceRecord.recordedById = recordedById;
        } else {
          attendanceRecord = queryRunner.manager.create(AttendanceRecord, {
            studentId: recordDto.studentId,
            date: date,
            status: recordDto.status,
            notes: recordDto.remarks,
            recordedById,
            isScanned: false,
          });
        }

        const saved = await queryRunner.manager.save(AttendanceRecord, attendanceRecord);
        savedRecords.push(saved);
        
        // TODO: Emit events here or after transaction commit? 
        // Better after commit to avoid side effects if rollback happens, but we need the entities.
        // For simplicity, we skip complex event emission inside transaction for now or assume success.
      }

      await queryRunner.commitTransaction();
      return savedRecords;
    } catch (err) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Failed to mark register: ${err.message}`, err.stack);
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getRegister(classId: string, date: Date): Promise<AttendanceRecord[]> {
    return this.getClassAttendance(classId, date);
  }

  async getDailyStats(date: Date, classId?: string): Promise<any> {
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    const where: any = { date: Equal(normalizedDate) };
    if (classId) {
      const students = await this.studentRepository.find({ where: { classId } });
      if (students.length === 0) return { present: 0, absent: 0, late: 0, excused: 0, total: 0 };
      where.studentId = In(students.map(s => s.id));
    }

    const records = await this.attendanceRepository.find({ where });

    return {
      present: records.filter(r => r.status === AttendanceStatus.PRESENT).length,
      absent: records.filter(r => r.status === AttendanceStatus.ABSENT).length,
      late: records.filter(r => r.status === AttendanceStatus.LATE).length,
      excused: records.filter(r => r.status === AttendanceStatus.EXCUSED).length,
      total: records.length,
    };
  }

  async getConsecutiveAbsences(threshold: number = 3, daysLookback: number = 10): Promise<any[]> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysLookback);
    
    // Fetch all absent records in the lookback period
    const records = await this.attendanceRepository.find({
      where: {
        date: Between(startDate, new Date()),
      },
      order: { date: 'DESC' },
    });

    const studentAbsences: Record<string, { count: number; lastDate: Date }> = {};
    const results: any[] = [];

    // Simple heuristic: count total absences in lookback for each student
    // and see if they meet the threshold. 
    // For true "consecutive", we'd need to check dates sequence.
    
    // Group records by student
    const grouped = records.reduce((acc, r) => {
      if (!acc[r.studentId]) acc[r.studentId] = [];
      acc[r.studentId].push(r);
      return acc;
    }, {} as Record<string, AttendanceRecord[]>);

    for (const [studentId, studentRecords] of Object.entries(grouped)) {
      let consecutiveCount = 0;
      // studentRecords are sorted by date DESC
      for (const r of studentRecords) {
        if (r.status === AttendanceStatus.ABSENT) {
          consecutiveCount++;
        } else if (r.status === AttendanceStatus.PRESENT || r.status === AttendanceStatus.LATE) {
          // Break on first presence
          break;
        }
      }

      if (consecutiveCount >= threshold) {
        results.push({
          studentId,
          count: consecutiveCount,
        });
      }
    }

    return results;
  }

  async recordAttendance(data: {
    studentId: string;
    date: Date;
    status: AttendanceStatus;
    reason?: string;
    recordedById: string;
    notes?: string;
  }): Promise<AttendanceRecord> {
    const student = await this.studentRepository.findOne({
      where: { id: data.studentId },
      relations: ['parent'],
    });

    if (!student) {
      throw new NotFoundException(`Student ${data.studentId} not found`);
    }

    const record = this.attendanceRepository.create(data);
    const savedRecord = await this.attendanceRepository.save(record);

    // Emit event for absent/late students
    if (data.status === AttendanceStatus.ABSENT || data.status === AttendanceStatus.LATE) {
      this.eventEmitter.emit('student.absent', {
        student,
        record: savedRecord,
      });

      // Auto-alert parent if absent
      if (data.status === AttendanceStatus.ABSENT && student.parentId) {
        await this.messagingService.createMessage({
          type: MessageType.ALERT,
          audience: MessageAudience.INDIVIDUAL,
          priority: MessagePriority.HIGH,
          subject: `Absence Notice: ${student.firstName} ${student.lastName}`,
          content: `Your child ${student.firstName} ${student.lastName} was marked as absent on ${data.date.toLocaleDateString()}. ${data.reason ? `Reason: ${data.reason}` : ''}`,
          senderId: data.recordedById,
          recipientIds: [student.parentId],
          deliveryChannels: ['IN_APP', 'SMS'],
        });
      }
    }

    return savedRecord;
  }

  async getStudentAttendance(
    studentId: string,
    startDate?: Date,
    endDate?: Date,
  ): Promise<AttendanceRecord[]> {
    const query: any = { studentId };

    if (startDate && endDate) {
      query.date = Between(startDate, endDate);
    }

    return this.attendanceRepository.find({
      where: query,
      order: { date: 'DESC' },
    });
  }

  async getClassAttendance(
    classId: string,
    date: Date,
  ): Promise<AttendanceRecord[]> {
    const students = await this.studentRepository.find({
      where: { classId },
    });

    // Return empty array if no students in class
    if (students.length === 0) {
      return [];
    }

    const studentIds = students.map((s) => s.id);

    // Normalize date to start of day for comparison
    const normalizedDate = new Date(date);
    normalizedDate.setHours(0, 0, 0, 0);

    return this.attendanceRepository.find({
      where: {
        studentId: In(studentIds),
        date: Equal(normalizedDate),
      },
      relations: ['student'],
    });
  }

  async getAttendanceTrends(studentId: string, days: number = 30): Promise<any> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const records = await this.getStudentAttendance(studentId, startDate, endDate);

    const stats = {
      present: records.filter((r) => r.status === AttendanceStatus.PRESENT).length,
      absent: records.filter((r) => r.status === AttendanceStatus.ABSENT).length,
      late: records.filter((r) => r.status === AttendanceStatus.LATE).length,
      excused: records.filter((r) => r.status === AttendanceStatus.EXCUSED).length,
      total: records.length,
      attendanceRate: 0,
    };

    if (stats.total > 0) {
      stats.attendanceRate = (stats.present / stats.total) * 100;
    }

    return stats;
  }

  // Scan-in functionality - scan student card to check in
  async scanIn(cardNumber: string, recordedById: string, expectedCheckInTime?: string): Promise<AttendanceRecord> {
    // Validate card and get student
    const card = await this.studentCardService.validateCard(cardNumber);
    if (!card || !card.student) {
      throw new NotFoundException('Invalid or inactive student card');
    }

    const student = card.student;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if attendance record already exists for today
    let record = await this.attendanceRepository.findOne({
      where: {
        studentId: student.id,
        date: Equal(today),
      },
    });

    const checkInTime = new Date();
    const expectedTime = expectedCheckInTime || this.DEFAULT_CHECK_IN_TIME;
    
    // Determine if late (check if check-in time is after expected time)
    const isLate = this.isCheckInLate(checkInTime, expectedTime);
    const status = isLate ? AttendanceStatus.LATE : AttendanceStatus.PRESENT;

    if (record) {
      // Update existing record
      if (record.status === AttendanceStatus.ABSENT || record.status === AttendanceStatus.EXCUSED) {
        // Can override absent/excused if they actually showed up
        record.status = status;
      }
      record.checkInTime = checkInTime;
      record.isScanned = true;
      record.expectedCheckInTime = expectedTime;
      record.recordedById = recordedById;
      record = await this.attendanceRepository.save(record);
    } else {
      // Create new record
      record = this.attendanceRepository.create({
        studentId: student.id,
        date: today,
        status,
        checkInTime,
        isScanned: true,
        expectedCheckInTime: expectedTime,
        recordedById,
      });
      record = await this.attendanceRepository.save(record);
    }

    // Emit event if late
    if (status === AttendanceStatus.LATE) {
      this.eventEmitter.emit('student.late', {
        student,
        record,
      });
    }

    return record;
  }

  // Scan-out functionality - scan student card to check out
  async scanOut(cardNumber: string, recordedById?: string): Promise<AttendanceRecord> {
    // Validate card and get student
    const card = await this.studentCardService.validateCard(cardNumber);
    if (!card || !card.student) {
      throw new NotFoundException('Invalid or inactive student card');
    }

    const student = card.student;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find attendance record for today
    const record = await this.attendanceRepository.findOne({
      where: {
        studentId: student.id,
        date: Equal(today),
      },
    });

    if (!record) {
      throw new NotFoundException('No attendance record found for today. Student must check in first.');
    }

    if (record.checkOutTime) {
      throw new BadRequestException('Student has already checked out today');
    }

    const checkOutTime = new Date();
    record.checkOutTime = checkOutTime;
    if (recordedById) {
      record.recordedById = recordedById;
    }

    return this.attendanceRepository.save(record);
  }

  // Automatic check-out - marks all present/late students as checked out
  async autoCheckOut(checkOutTime: string = this.DEFAULT_CHECK_OUT_TIME): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Find all records for today that haven't checked out yet
    const records = await this.attendanceRepository.find({
      where: {
        date: Equal(today),
        checkOutTime: null,
        status: In([AttendanceStatus.PRESENT, AttendanceStatus.LATE]),
      },
    });

    const checkOutDateTime = new Date();
    const [hours, minutes, seconds] = checkOutTime.split(':').map(Number);
    checkOutDateTime.setHours(hours, minutes, seconds || 0, 0);

    for (const record of records) {
      record.checkOutTime = checkOutDateTime;
      await this.attendanceRepository.save(record);
    }

    return records.length;
  }

  // Close the day - mark all students who haven't checked in as ABSENT
  async closeDay(closedById: string, classId?: string, expectedCheckInTime?: string): Promise<{ absent: number; present: number; late: number }> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all students (optionally filtered by class)
    const query: any = {};
    if (classId) {
      query.classId = classId;
    }
    const students = await this.studentRepository.find({ where: query });

    let absentCount = 0;
    let presentCount = 0;
    let lateCount = 0;

    for (const student of students) {
      // Check if attendance record exists
      let record = await this.attendanceRepository.findOne({
        where: {
          studentId: student.id,
          date: Equal(today),
        },
        relations: ['student'],
      });

      // Load student with parent relation for messaging
      const studentWithParent = await this.studentRepository.findOne({
        where: { id: student.id },
        relations: ['parent'],
      });

      if (!record) {
        // No record exists - mark as ABSENT
        record = this.attendanceRepository.create({
          studentId: student.id,
          date: today,
          status: AttendanceStatus.ABSENT,
          dayClosed: true,
          recordedById: closedById,
          expectedCheckInTime: expectedCheckInTime || this.DEFAULT_CHECK_IN_TIME,
        });
        record = await this.attendanceRepository.save(record);
        absentCount++;

        // Alert parent about absence
        if (studentWithParent?.parentId) {
          await this.messagingService.createMessage({
            type: MessageType.ALERT,
            audience: MessageAudience.INDIVIDUAL,
            priority: MessagePriority.HIGH,
            subject: `Absence Notice: ${student.firstName} ${student.lastName}`,
            content: `Your child ${student.firstName} ${student.lastName} was marked as absent on ${today.toLocaleDateString()}.`,
            senderId: closedById,
            recipientIds: [studentWithParent.parentId],
            deliveryChannels: ['IN_APP', 'SMS'],
          });
        }

        this.eventEmitter.emit('student.absent', {
          student: studentWithParent || student,
          record,
        });
      } else {
        // Mark day as closed
        record.dayClosed = true;
        await this.attendanceRepository.save(record);

        // Count statuses
        if (record.status === AttendanceStatus.PRESENT) presentCount++;
        else if (record.status === AttendanceStatus.LATE) lateCount++;
        else if (record.status === AttendanceStatus.ABSENT) absentCount++;
      }
    }

    return { absent: absentCount, present: presentCount, late: lateCount };
  }

  // Mark student as excused (given permission)
  async markExcused(
    studentId: string,
    date: Date,
    reason: string,
    recordedById: string,
  ): Promise<AttendanceRecord> {
    const student = await this.studentRepository.findOne({
      where: { id: studentId },
    });

    if (!student) {
      throw new NotFoundException(`Student ${studentId} not found`);
    }

    const recordDate = new Date(date);
    recordDate.setHours(0, 0, 0, 0);

    let record = await this.attendanceRepository.findOne({
      where: {
        studentId: student.id,
        date: Equal(recordDate),
      },
    });

    if (record) {
      record.status = AttendanceStatus.EXCUSED;
      record.reason = reason;
      record.recordedById = recordedById;
    } else {
      record = this.attendanceRepository.create({
        studentId: student.id,
        date: recordDate,
        status: AttendanceStatus.EXCUSED,
        reason,
        recordedById,
      });
    }

    return this.attendanceRepository.save(record);
  }

  // Helper: Check if check-in is late
  private isCheckInLate(checkInTime: Date, expectedTime: string): boolean {
    const [hours, minutes, seconds] = expectedTime.split(':').map(Number);
    const expectedDateTime = new Date(checkInTime);
    expectedDateTime.setHours(hours, minutes, seconds || 0, 0);

    return checkInTime > expectedDateTime;
  }
}
