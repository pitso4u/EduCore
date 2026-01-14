import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AttendanceService } from './attendance.service';
import { Student } from './entities/student.entity';
import { AttendanceRecord, AttendanceStatus } from './entities/attendance-record.entity';
import { MessagingService } from '../../core/messaging/messaging.service';
import { StudentCardService } from '../student-card/student-card.service';
import { CreateAttendanceBatchDto, CreateAttendanceRecordDto } from './dto/create-attendance.dto';
import { Repository, DataSource, QueryRunner } from 'typeorm';

describe('AttendanceService', () => {
  let service: AttendanceService;
  let attendanceRepository: Repository<AttendanceRecord>;
  let dataSource: DataSource;
  let queryRunner: QueryRunner;

  const mockAttendanceRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
  };

  const mockStudentRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
  };

  const mockMessagingService = {
    createMessage: jest.fn(),
  };

  const mockStudentCardService = {
    validateCard: jest.fn(),
  };

  const mockEventEmitter = {
    emit: jest.fn(),
  };

  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
    manager: {
      save: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        {
          provide: getRepositoryToken(AttendanceRecord),
          useValue: mockAttendanceRepository,
        },
        {
          provide: getRepositoryToken(Student),
          useValue: mockStudentRepository,
        },
        {
          provide: MessagingService,
          useValue: mockMessagingService,
        },
        {
          provide: StudentCardService,
          useValue: mockStudentCardService,
        },
        {
          provide: EventEmitter2,
          useValue: mockEventEmitter,
        },
        {
          provide: DataSource,
          useValue: mockDataSource,
        },
      ],
    }).compile();

    service = module.get<AttendanceService>(AttendanceService);
    attendanceRepository = module.get<Repository<AttendanceRecord>>(getRepositoryToken(AttendanceRecord));
    dataSource = module.get<DataSource>(DataSource);
    queryRunner = mockQueryRunner as unknown as QueryRunner;
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('markRegister', () => {
    it('should save multiple attendance records in a transaction', async () => {
      const batchDto: CreateAttendanceBatchDto = {
        classId: 'class-1',
        date: '2023-10-27',
        records: [
          { studentId: 'student-1', status: AttendanceStatus.PRESENT },
          { studentId: 'student-2', status: AttendanceStatus.ABSENT, remarks: 'Sick' },
        ],
      };
      const userId = 'teacher-1';

      // Mock queryRunner behavior
      (mockQueryRunner.manager.findOne as jest.Mock).mockResolvedValue(null); // No existing record
      (mockQueryRunner.manager.create as jest.Mock).mockImplementation((entity) => entity);
      (mockQueryRunner.manager.save as jest.Mock).mockImplementation((entity) => Promise.resolve({ ...entity, id: 'record-id' }));

      // @ts-ignore
      await service.markRegister(batchDto, userId);

      expect(mockDataSource.createQueryRunner).toHaveBeenCalled();
      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();
      
      // Expect 2 saves
      expect(mockQueryRunner.manager.save).toHaveBeenCalledTimes(2);
      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });

    it('should rollback transaction on error', async () => {
      const batchDto: CreateAttendanceBatchDto = {
        classId: 'class-1',
        date: '2023-10-27',
        records: [{ studentId: 'student-1', status: AttendanceStatus.PRESENT }],
      };
      const userId = 'teacher-1';

      (mockQueryRunner.manager.findOne as jest.Mock).mockRejectedValue(new Error('DB Error'));

      // @ts-ignore
      await expect(service.markRegister(batchDto, userId)).rejects.toThrow('DB Error');

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('getRegister', () => {
      it('should return attendance records for a class and date', async () => {
          const classId = 'class-1';
          const date = new Date('2023-10-27');
          const mockRecords = [{ id: '1', studentId: 's1', status: 'PRESENT' }];

          mockAttendanceRepository.find.mockResolvedValue(mockRecords);
          mockStudentRepository.find.mockResolvedValue([{ id: 's1', classId }]);

          // @ts-ignore
          const result = await service.getRegister(classId, date);
          
          expect(result).toEqual(mockRecords);
      });
  });

  describe('getAttendanceTrends', () => {
    it('should calculate correct stats for a student', async () => {
      const studentId = 'student-1';
      const mockRecords = [
        { status: AttendanceStatus.PRESENT },
        { status: AttendanceStatus.ABSENT },
        { status: AttendanceStatus.LATE },
      ];
      mockAttendanceRepository.find.mockResolvedValue(mockRecords);

      const stats = await service.getAttendanceTrends(studentId, 30);

      expect(stats.present).toBe(1);
      expect(stats.absent).toBe(1);
      expect(stats.late).toBe(1);
      expect(stats.total).toBe(3);
      expect(stats.attendanceRate).toBeCloseTo(33.33);
    });
  });

  describe('getDailyStats', () => {
    it('should return daily attendance breakdown', async () => {
      const date = new Date('2023-10-27');
      const mockRecords = [
        { status: AttendanceStatus.PRESENT },
        { status: AttendanceStatus.PRESENT },
        { status: AttendanceStatus.ABSENT },
      ];
      mockAttendanceRepository.find.mockResolvedValue(mockRecords);

      // @ts-ignore
      const stats = await service.getDailyStats(date);

      expect(stats.present).toBe(2);
      expect(stats.absent).toBe(1);
      expect(stats.total).toBe(3);
    });
  });

  describe('getConsecutiveAbsences', () => {
    it('should identify students with consecutive absences', async () => {
      const threshold = 2;
      const mockRecords = [
        { studentId: 's1', date: new Date('2023-10-27'), status: AttendanceStatus.ABSENT },
        { studentId: 's1', date: new Date('2023-10-26'), status: AttendanceStatus.ABSENT },
        { studentId: 's2', date: new Date('2023-10-27'), status: AttendanceStatus.ABSENT },
        { studentId: 's2', date: new Date('2023-10-26'), status: AttendanceStatus.PRESENT },
      ];
      mockAttendanceRepository.find.mockResolvedValue(mockRecords);

      // @ts-ignore
      const results = await service.getConsecutiveAbsences(threshold);

      expect(results.length).toBe(1);
      expect(results[0].studentId).toBe('s1');
      expect(results[0].count).toBe(2);
    });
  });
});
